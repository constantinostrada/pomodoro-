import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Same convention as page.timer.test.mjs: no jsdom / TS loader available, so
// each AC is verified by asserting the structural shape of page.tsx source.
// The operator validates runtime behaviour in the dev-server preview.

function extractArrowHandlerBody(name) {
  const re = new RegExp(
    `const\\s+${name}\\s*=\\s*\\([^)]*\\)[^=]*=>\\s*\\{([\\s\\S]*?)\\};`,
  );
  const m = pageSrc.match(re);
  assert.ok(m, `expected an arrow handler named ${name}`);
  return m[1];
}

function extractAllUseEffectBodies() {
  // Returns the argument-list contents of every useEffect call in the file.
  const bodies = [];
  let cursor = 0;
  while (true) {
    const start = pageSrc.indexOf('useEffect(', cursor);
    if (start < 0) break;
    let depth = 0;
    let i = pageSrc.indexOf('(', start);
    const open = i;
    for (; i < pageSrc.length; i += 1) {
      const ch = pageSrc[i];
      if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth === 0) {
          bodies.push(pageSrc.slice(open + 1, i));
          cursor = i + 1;
          break;
        }
      }
    }
    if (depth !== 0) throw new Error('useEffect args did not balance');
  }
  return bodies;
}

function findTransitionEffect() {
  // The mode-switch effect is the one that references mode and one of the
  // duration constants in its body (NOT the tick effect, which only contains
  // setInterval).
  const all = extractAllUseEffectBodies();
  const transition = all.find(
    (b) => /\bmode\b/.test(b) && /BREAK_SECONDS|INITIAL_SECONDS/.test(b),
  );
  assert.ok(transition, 'expected a useEffect that handles mode transitions');
  return transition;
}

test('ac-1 mode label "work" | "break" rendered above the timer', () => {
  // State exists with the exact union type.
  assert.match(pageSrc, /'work'\s*\|\s*'break'/);
  assert.match(pageSrc, /useState[\s\S]*?\(\s*['"]work['"]\s*\)/);
  // Label element rendered with a test id.
  assert.match(pageSrc, /data-testid="mode-label"/);
  // Label appears BEFORE the timer-display in JSX source order.
  const labelIdx = pageSrc.indexOf('data-testid="mode-label"');
  const timerIdx = pageSrc.indexOf('data-testid="timer-display"');
  assert.ok(labelIdx > 0, 'mode label must be rendered');
  assert.ok(
    labelIdx < timerIdx,
    'mode label must appear above (before) the timer in JSX',
  );
  // Label text reflects both modes — there is a branch on mode === 'work' or
  // 'break' that yields the user-facing string.
  assert.match(pageSrc, /mode\s*===?\s*['"]work['"]/);
  assert.match(pageSrc, /['"]Work['"][\s\S]{0,40}['"]Break['"]/);
});

test('ac-2 finishing work → switch to break + auto-start', () => {
  const eff = findTransitionEffect();
  // Triggers only when the timer has elapsed.
  assert.match(eff, /secondsLeft\s*[=>]==?\s*0|secondsLeft\s*>\s*0/);
  // work → break branch sets mode to 'break' and reloads BREAK_SECONDS.
  assert.match(
    eff,
    /mode\s*===?\s*['"]work['"][\s\S]*?setMode\s*\(\s*['"]break['"]\s*\)/,
  );
  assert.match(
    eff,
    /setMode\s*\(\s*['"]break['"]\s*\)[\s\S]*?setSecondsLeft\s*\(\s*BREAK_SECONDS\b/,
  );
  // Auto-start: the transition effect must NOT pause the timer.
  assert.ok(
    !/setIsRunning\s*\(\s*false\s*\)/.test(eff),
    'transition effect must not pause — auto-start required',
  );
});

test('ac-3 finishing break → switch to work + auto-start', () => {
  const eff = findTransitionEffect();
  // break → work branch sets mode to 'work' and reloads INITIAL_SECONDS.
  assert.match(
    eff,
    /setMode\s*\(\s*['"]work['"]\s*\)[\s\S]*?setSecondsLeft\s*\(\s*(?:INITIAL_SECONDS|25\s*\*\s*60|1500)\b/,
  );
  // The else (break) branch lives in the same effect as the work branch.
  assert.match(eff, /else\b[\s\S]*?setMode\s*\(\s*['"]work['"]\s*\)/);
  // Auto-start: still no pause.
  assert.ok(
    !/setIsRunning\s*\(\s*false\s*\)/.test(eff),
    'transition effect must not pause — auto-start required',
  );
});

test('ac-4 pomodoros-completed counter increments only on work→break', () => {
  // Counter state exists.
  assert.match(pageSrc, /useState[\s\S]*?\(\s*0\s*\)/);
  assert.match(pageSrc, /pomodorosCompleted\b/);
  // Counter is rendered to the DOM with a test id and the variable.
  assert.match(pageSrc, /data-testid="pomodoros-completed"/);
  assert.match(pageSrc, /\{\s*pomodorosCompleted\s*\}/);
  // The increment lives in the work→break branch and ONLY there.
  const eff = findTransitionEffect();
  const workBranch = eff.match(
    /if\s*\(\s*mode\s*===?\s*['"]work['"]\s*\)\s*\{([\s\S]*?)\}\s*else/,
  );
  assert.ok(workBranch, 'expected an if(mode === work) { ... } else block');
  assert.match(
    workBranch[1],
    /setPomodorosCompleted\s*\(/,
    'work branch must increment the counter',
  );
  // The else (break) branch must NOT increment the counter.
  const elseBranch = eff.match(/else\s*\{([\s\S]*?)\}/);
  assert.ok(elseBranch, 'expected an else branch');
  assert.ok(
    !/setPomodorosCompleted\b/.test(elseBranch[1]),
    'break→work branch must NOT increment the pomodoro counter',
  );
});

test('ac-5 Reset clears the counter and returns to work / 25:00', () => {
  const body = extractArrowHandlerBody('handleReset');
  // Stops the countdown.
  assert.match(body, /setIsRunning\s*\(\s*false\s*\)/);
  // Mode restored to work.
  assert.match(body, /setMode\s*\(\s*['"]work['"]\s*\)/);
  // Timer restored to 25:00.
  assert.match(
    body,
    /setSecondsLeft\s*\(\s*(?:INITIAL_SECONDS|25\s*\*\s*60|1500)\s*\)/,
  );
  // Counter cleared to 0.
  assert.match(body, /setPomodorosCompleted\s*\(\s*0\s*\)/);
});
