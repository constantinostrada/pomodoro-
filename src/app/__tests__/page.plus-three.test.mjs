import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Project uses node --test against raw .tsx source (no jsdom / TS loader).
// Tests assert the structural shape that satisfies the AC; the operator
// validates runtime behaviour live in the dev-server preview.

function extractButtonByTestId(testId) {
  const re = new RegExp(
    `<button\\b[\\s\\S]*?data-testid=["']${testId}["'][\\s\\S]*?</button>`,
  );
  const m = pageSrc.match(re);
  assert.ok(m, `expected a <button> with data-testid="${testId}"`);
  return m[0];
}

test('ac-1 a "+3" button exists wired to a click handler', () => {
  const btn = extractButtonByTestId('plus-3-button');
  // Label must be exactly +3 (string content of the button).
  assert.match(btn, /\+3/, 'button text content must include +3');
  // Must have an onClick handler.
  assert.match(btn, /onClick=\{[^}]*\}/, '+3 button must have onClick');
});

test('ac-2 the +3 handler adds 3 to secondsLeft via setSecondsLeft', () => {
  const handlerMatch = pageSrc.match(
    /const\s+handlePlusThree\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\};/,
  );
  assert.ok(handlerMatch, 'expected a handlePlusThree arrow function');
  const body = handlerMatch[1];
  // Functional updater that adds 3 to the current value.
  assert.match(
    body,
    /setSecondsLeft\s*\(\s*\(\s*\w+\s*\)\s*=>\s*\w+\s*\+\s*3\s*\)/,
    'handlePlusThree must call setSecondsLeft((s) => s + 3)',
  );
});

test('ac-3 the +3 button is wired to handlePlusThree specifically', () => {
  const btn = extractButtonByTestId('plus-3-button');
  assert.match(
    btn,
    /onClick=\{\s*handlePlusThree\s*\}/,
    '+3 button onClick must reference handlePlusThree',
  );
});

test('ac-4 the previous +2 button has been removed (no parallel buttons)', () => {
  assert.doesNotMatch(
    pageSrc,
    /data-testid=["']plus-2-button["']/,
    'plus-2-button data-testid should no longer exist after rename',
  );
  assert.doesNotMatch(
    pageSrc,
    /handlePlusTwo/,
    'handlePlusTwo handler should no longer exist after rename',
  );
});
