import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Project uses node --test against raw .tsx source (no jsdom / TS loader).
// Tests assert the structural shape that satisfies each AC; the operator
// validates runtime behaviour live in the dev-server preview.

function extractButton(label) {
  const re = new RegExp(
    `<button\\b[\\s\\S]*?>[\\s\\S]*?\\b${label}\\b[\\s\\S]*?</button>`,
  );
  const m = pageSrc.match(re);
  assert.ok(m, `expected a <button> labelled ${label}`);
  return m[0];
}

function extractUseEffectBody() {
  // Find the useEffect that contains setInterval; return everything between
  // its opening parenthesis and the matching closing one.
  const start = pageSrc.indexOf('useEffect(');
  assert.ok(start >= 0, 'expected a useEffect call');
  let depth = 0;
  let i = pageSrc.indexOf('(', start);
  const open = i;
  for (; i < pageSrc.length; i += 1) {
    const ch = pageSrc[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return pageSrc.slice(open + 1, i);
    }
  }
  throw new Error('useEffect arguments did not close');
}

test('ac-1 Start click triggers a 1s decrement via setInterval', () => {
  // Client component required for hooks.
  assert.match(pageSrc, /^['"]use client['"];/m);
  // State for remaining seconds.
  assert.match(pageSrc, /useState[\s\S]*?\(/);
  // Start button wired to a handler that turns the running flag on.
  const startBtn = extractButton('Start');
  assert.match(startBtn, /onClick=\{[^}]*\}/, 'Start must have onClick');
  // setInterval with a 1000ms cadence decrements the counter.
  const eff = extractUseEffectBody();
  assert.match(eff, /setInterval\s*\(/);
  assert.match(eff, /,\s*1000\s*\)/, 'interval must tick every 1000ms');
  assert.match(eff, /s\s*-\s*1|secondsLeft\s*-\s*1/, 'tick must subtract 1 second');
});

test('ac-2 Pause click stops countdown but preserves current value', () => {
  const pauseBtn = extractButton('Pause');
  assert.match(pauseBtn, /onClick=\{[^}]*\}/, 'Pause must have onClick');
  // The pause handler must NOT reset secondsLeft — only flip the running flag.
  const pauseHandlerMatch = pageSrc.match(
    /const\s+handlePause\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\};/,
  );
  assert.ok(pauseHandlerMatch, 'expected a handlePause arrow function');
  const body = pauseHandlerMatch[1];
  assert.match(body, /setIsRunning\s*\(\s*false\s*\)/);
  assert.ok(
    !/setSecondsLeft\b/.test(body),
    'handlePause must NOT mutate secondsLeft (preserves value)',
  );
});

test('ac-3 Start after Pause resumes from the preserved value', () => {
  // The Start handler must only set the running flag — it must NOT reset
  // secondsLeft, otherwise resuming would jump back to 25:00.
  const startHandlerMatch = pageSrc.match(
    /const\s+handleStart\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\};/,
  );
  assert.ok(startHandlerMatch, 'expected a handleStart arrow function');
  const body = startHandlerMatch[1];
  assert.match(body, /setIsRunning\s*\(\s*true\s*\)/);
  assert.ok(
    !/setSecondsLeft\b/.test(body),
    'handleStart must NOT touch secondsLeft (so Pause→Start resumes)',
  );
});

test('ac-4 Reset returns timer to 25:00 and stops the countdown', () => {
  const resetBtn = extractButton('Reset');
  assert.match(resetBtn, /onClick=\{[^}]*\}/, 'Reset must have onClick');
  const resetHandlerMatch = pageSrc.match(
    /const\s+handleReset\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\};/,
  );
  assert.ok(resetHandlerMatch, 'expected a handleReset arrow function');
  const body = resetHandlerMatch[1];
  assert.match(body, /setIsRunning\s*\(\s*false\s*\)/, 'Reset must stop the countdown');
  // 25 minutes = 25 * 60 seconds (or 1500 literal).
  assert.match(
    body,
    /setSecondsLeft\s*\(\s*(?:INITIAL_SECONDS|25\s*\*\s*60|1500)\s*\)/,
    'Reset must set secondsLeft back to 25:00',
  );
});

test('ac-5 useEffect returns a clearInterval cleanup so unmount does not leak', () => {
  const eff = extractUseEffectBody();
  // The effect must capture the interval id and return a cleanup that clears it.
  assert.match(eff, /setInterval\s*\(/);
  assert.match(eff, /clearInterval\s*\(/, 'cleanup must call clearInterval');
  // The cleanup must be returned from the effect callback.
  assert.match(eff, /return\s*\(\s*\)\s*=>\s*[\s\S]*?clearInterval/);
});
