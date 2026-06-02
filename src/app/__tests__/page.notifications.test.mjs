import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Source-level assertions, same convention as the other test files in this
// directory: no jsdom / Web Audio mock available, so each AC is verified by
// asserting the structural shape of page.tsx. The operator validates runtime
// behaviour in the dev-server preview.

function extractArrowHandlerBody(name) {
  const re = new RegExp(
    `const\\s+${name}\\s*=\\s*\\([^)]*\\)[^=]*=>\\s*\\{([\\s\\S]*?)\\};`,
  );
  const m = pageSrc.match(re);
  assert.ok(m, `expected an arrow handler named ${name}`);
  return m[1];
}

function extractAllUseEffectBodies() {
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
  const all = extractAllUseEffectBodies();
  const transition = all.find(
    (b) => /\bmode\b/.test(b) && /BREAK_SECONDS|INITIAL_SECONDS/.test(b),
  );
  assert.ok(transition, 'expected a useEffect that handles mode transitions');
  return transition;
}

test('ac-1 mode transition plays a ~0.3s sine-wave beep via Web Audio API', () => {
  // Web Audio API: AudioContext + oscillator + sine type.
  assert.match(pageSrc, /\bAudioContext\b/);
  assert.match(pageSrc, /createOscillator\s*\(/);
  assert.match(pageSrc, /['"]sine['"]/);
  // Duration ~0.3s — either the literal or as currentTime offset.
  assert.match(
    pageSrc,
    /currentTime\s*\+\s*0\.3|stop\s*\([^)]*0\.3|BEEP_DURATION_SECONDS\s*=\s*0\.3/,
  );
  // The transition effect fires the beep on BOTH branches (work→break and
  // break→work), so the helper must be called at least twice inside it.
  const eff = findTransitionEffect();
  const calls = eff.match(/playBeep\s*\(\s*\)/g) || [];
  assert.ok(
    calls.length >= 2,
    `playBeep() must fire on both transitions — found ${calls.length} call(s)`,
  );
});

test('ac-2 timer pulses emerald entering work / amber entering break for ~1s', () => {
  // Flash colour state exists with the literal color tokens.
  assert.match(pageSrc, /['"]emerald['"]/);
  assert.match(pageSrc, /['"]amber['"]/);

  const eff = findTransitionEffect();
  // Work → break branch (entering break) flashes amber.
  assert.match(
    eff,
    /mode\s*===?\s*['"]work['"][\s\S]*?triggerFlash\s*\(\s*['"]amber['"]\s*\)/,
    'entering break must triggerFlash("amber")',
  );
  // Break → work branch (entering work, the else clause) flashes emerald.
  assert.match(
    eff,
    /else\b[\s\S]*?triggerFlash\s*\(\s*['"]emerald['"]\s*\)/,
    'entering work must triggerFlash("emerald")',
  );

  // A 1000ms timeout clears the flash so the pulse is roughly 1s.
  assert.match(
    pageSrc,
    /setTimeout\s*\([^,]+,\s*(?:1000|FLASH_DURATION_MS)\s*\)/,
    'flash must auto-clear after ~1s',
  );

  // The timer-display node renders a class that uses both emerald and amber
  // color tokens (so the visual flash is actually applied to the DOM).
  assert.match(pageSrc, /text-emerald-\d/);
  assert.match(pageSrc, /text-amber-\d/);
  // And it uses animate-pulse to actually "pulse".
  assert.match(pageSrc, /animate-pulse/);
});

test('ac-3 unfocused tab shows Notification with the exact required copy', () => {
  // Notification API is referenced and permission is requested.
  assert.match(pageSrc, /\bNotification\b/);
  assert.match(pageSrc, /Notification\.requestPermission\s*\(/);
  // A focus / visibility guard prevents the popup when the tab IS focused.
  assert.match(pageSrc, /document\.hasFocus\s*\(|document\.hidden/);
  // Both exact strings appear verbatim, with em-dashes preserved.
  assert.ok(
    pageSrc.includes('Work done — break time'),
    'must include exact string "Work done — break time"',
  );
  assert.ok(
    pageSrc.includes('Break over — back to work'),
    'must include exact string "Break over — back to work"',
  );
  // The transition effect actually dispatches them (one per branch).
  const eff = findTransitionEffect();
  assert.match(
    eff,
    /mode\s*===?\s*['"]work['"][\s\S]*?Work done — break time/,
    'work→break branch must send "Work done — break time"',
  );
  assert.match(
    eff,
    /else\b[\s\S]*?Break over — back to work/,
    'break→work branch must send "Break over — back to work"',
  );
});

test('ac-4 rapid reset does not stack beeps — in-flight oscillator is stopped', () => {
  // The oscillator is tracked across renders via useRef so it can be cancelled.
  assert.match(pageSrc, /useRef\b/);
  assert.match(pageSrc, /oscillatorRef\b/);
  // playBeep itself stops any previous beep before starting a new one
  // (so back-to-back transitions don't stack either).
  const playBeepBody = pageSrc.match(
    /const\s+playBeep\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\n\s{0,4}\};/,
  );
  assert.ok(playBeepBody, 'expected a playBeep arrow function');
  assert.match(
    playBeepBody[1],
    /cleanupBeep\s*\(\s*\)|oscillatorRef\.current[\s\S]*?\.stop\s*\(/,
    'playBeep must cancel any previous oscillator before starting',
  );
  // handleReset wipes the in-flight beep so a fast Reset does not let the
  // previous transition's sound keep playing on top of the next one.
  const body = extractArrowHandlerBody('handleReset');
  assert.match(
    body,
    /cleanupBeep\s*\(\s*\)/,
    'handleReset must call cleanupBeep() to kill any in-flight oscillator',
  );
});
