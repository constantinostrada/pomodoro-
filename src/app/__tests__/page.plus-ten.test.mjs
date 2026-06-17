import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

test('plus-ten button is rendered with data-testid and +10 label', () => {
  const btn = pageSrc.match(
    /<button\b[\s\S]*?data-testid="plus-10-button"[\s\S]*?<\/button>/,
  );
  assert.ok(btn, 'expected a <button> with data-testid="plus-10-button"');
  assert.match(btn[0], /\+10/, 'button must show the label +10');
  assert.match(btn[0], /onClick=\{handlePlusTen\}/, 'button must wire onClick to handlePlusTen');
});

test('handlePlusTen increments secondsLeft by 10', () => {
  const handlerMatch = pageSrc.match(
    /const\s+handlePlusTen\s*=\s*\([^)]*\)[^=]*=>\s*\{([\s\S]*?)\};/,
  );
  assert.ok(handlerMatch, 'expected a handlePlusTen arrow function');
  const body = handlerMatch[1];
  assert.match(
    body,
    /setSecondsLeft\s*\(\s*\(\s*s\s*\)\s*=>\s*s\s*\+\s*10\s*\)/,
    'handlePlusTen must call setSecondsLeft((s) => s + 10)',
  );
});
