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

test('ac-1 a "+2" button exists wired to a click handler', () => {
  const btn = extractButtonByTestId('plus-2-button');
  // Label must be exactly +2 (string content of the button).
  assert.match(btn, /\+2/, 'button text content must include +2');
  // Must have an onClick handler.
  assert.match(btn, /onClick=\{[^}]*\}/, '+2 button must have onClick');
});

test('ac-2 the +2 handler adds 2 to secondsLeft via setSecondsLeft', () => {
  const handlerMatch = pageSrc.match(
    /const\s+handlePlusTwo\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\};/,
  );
  assert.ok(handlerMatch, 'expected a handlePlusTwo arrow function');
  const body = handlerMatch[1];
  // Functional updater that adds 2 to the current value.
  assert.match(
    body,
    /setSecondsLeft\s*\(\s*\(\s*\w+\s*\)\s*=>\s*\w+\s*\+\s*2\s*\)/,
    'handlePlusTwo must call setSecondsLeft((s) => s + 2)',
  );
});

test('ac-3 the +2 button is wired to handlePlusTwo specifically', () => {
  const btn = extractButtonByTestId('plus-2-button');
  assert.match(
    btn,
    /onClick=\{\s*handlePlusTwo\s*\}/,
    '+2 button onClick must reference handlePlusTwo',
  );
});
