import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Project convention (see page.timer.test.mjs / page.modes.test.mjs):
// no jsdom / TS loader available — each AC is verified by asserting the
// structural shape of page.tsx source. Operator validates runtime behaviour
// in the dev-server preview.

function extractArrowHandlerBody(name) {
  const re = new RegExp(
    `const\\s+${name}\\s*=\\s*\\([^)]*\\)[^=]*=>\\s*\\{([\\s\\S]*?)\\};`,
  );
  const m = pageSrc.match(re);
  assert.ok(m, `expected an arrow handler named ${name}`);
  return m[1];
}

test('ac-1 Saltar button rendered next to Reset, gated on isRunning', () => {
  // The Saltar literal appears in source.
  const skipIdx = pageSrc.indexOf('Saltar');
  assert.ok(skipIdx > 0, 'expected the literal "Saltar" in page.tsx');

  // A <button> element labelled Saltar exists with an onClick handler.
  const skipBtnMatch = pageSrc.match(
    /<button\b[\s\S]*?>[\s\S]*?\bSaltar\b[\s\S]*?<\/button>/,
  );
  assert.ok(skipBtnMatch, 'expected a <button> labelled Saltar');
  assert.match(
    skipBtnMatch[0],
    /onClick=\{[^}]*\}/,
    'Saltar button must have an onClick handler',
  );

  // It is positioned next to (after) Reset in the JSX.
  const resetBtnMatch = pageSrc.match(
    /<button\b[\s\S]*?>[\s\S]*?\bReset\b[\s\S]*?<\/button>/,
  );
  assert.ok(resetBtnMatch, 'expected a <button> labelled Reset');
  const resetIdx = pageSrc.indexOf(resetBtnMatch[0]);
  assert.ok(skipIdx > resetIdx, 'Saltar must be rendered after Reset');

  // It is gated on isRunning so it is only visible while the timer runs.
  const between = pageSrc.slice(resetIdx, skipIdx);
  assert.match(
    between,
    /\{\s*isRunning\s*&&/,
    'Saltar must be conditionally rendered on {isRunning && ...}',
  );
});

test('ac-2 click Saltar in work → mode becomes break + secondsLeft = BREAK_SECONDS', () => {
  const body = extractArrowHandlerBody('handleSkip');
  // The handler branches on mode === 'work'.
  assert.match(body, /mode\s*===?\s*['"]work['"]/);
  // Work branch sets mode to 'break' and loads BREAK_SECONDS (= break_min*60).
  assert.match(
    body,
    /mode\s*===?\s*['"]work['"][\s\S]*?setMode\s*\(\s*['"]break['"]\s*\)/,
  );
  assert.match(
    body,
    /setMode\s*\(\s*['"]break['"]\s*\)[\s\S]*?setSecondsLeft\s*\(\s*BREAK_SECONDS\b/,
  );
  // BREAK_SECONDS is derived from break_min × 60 (see page.tsx constants).
  assert.match(pageSrc, /BREAK_SECONDS\s*=\s*breakMin\s*\*\s*60/);
});

test('ac-3 click Saltar in break → mode becomes work + secondsLeft = work_min * 60', () => {
  const body = extractArrowHandlerBody('handleSkip');
  // There is an else branch that sets mode to 'work' and reloads the work duration.
  assert.match(body, /else\b[\s\S]*?setMode\s*\(\s*['"]work['"]\s*\)/);
  assert.match(
    body,
    /setMode\s*\(\s*['"]work['"]\s*\)[\s\S]*?setSecondsLeft\s*\(\s*(?:INITIAL_SECONDS|workMin\s*\*\s*60)\s*\)/,
  );
  // INITIAL_SECONDS is derived from workMin × 60.
  assert.match(pageSrc, /INITIAL_SECONDS\s*=\s*workMin\s*\*\s*60/);
});

test('ac-4 handleSkip does NOT increment the pomodoro counter', () => {
  const body = extractArrowHandlerBody('handleSkip');
  assert.ok(
    !/setPomodorosCompleted\b/.test(body),
    'handleSkip must NOT touch setPomodorosCompleted (AC4)',
  );
});

test('ac-5 build prerequisites — page.tsx is well-typed TS without `any` in handleSkip', () => {
  // Smoke check: the handler is typed `(): void` like its peers and does not
  // reach for `any`. The actual `next lint` + `tsc --noEmit` runs are gates
  // executed by the daemon (npm run lint + npm run type-check); this test
  // additionally pins the handler shape so a regression is caught here.
  const declMatch = pageSrc.match(
    /const\s+handleSkip\s*=\s*\([^)]*\)\s*:\s*void\s*=>/,
  );
  assert.ok(declMatch, 'handleSkip must be declared with `: void` return type');
  const body = extractArrowHandlerBody('handleSkip');
  assert.ok(!/\bany\b/.test(body), 'handleSkip must not use `any`');
});
