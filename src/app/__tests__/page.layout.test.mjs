import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

test('ac-1 timer display shows 25:00 centered with large font', () => {
  assert.match(pageSrc, /data-testid="timer-display"/);
  assert.match(pageSrc, />\s*25:00\s*</);
  // centered (items-center on parent and text-center on timer)
  assert.match(pageSrc, /items-center/);
  assert.match(pageSrc, /text-center/);
  // visibly large (clamp min 4rem, max 8rem)
  assert.match(pageSrc, /clamp\(4rem,22vw,8rem\)/);
});

test('ac-2 three no-op buttons Start, Pause, Reset', () => {
  const buttonMatches = pageSrc.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? [];
  assert.equal(buttonMatches.length, 3, 'expected exactly 3 buttons');
  assert.ok(buttonMatches.some((b) => /\bStart\b/.test(b)), 'Start button missing');
  assert.ok(buttonMatches.some((b) => /\bPause\b/.test(b)), 'Pause button missing');
  assert.ok(buttonMatches.some((b) => /\bReset\b/.test(b)), 'Reset button missing');
  // no-op: none of the buttons should have an onClick handler in T1
  for (const b of buttonMatches) {
    assert.ok(!/onClick=/.test(b), 'buttons must be no-op in T1');
  }
});

test('ac-3 header "Pomodoro" rendered at top in an <h1>', () => {
  assert.match(pageSrc, /<header\b[\s\S]*?<h1\b[^>]*>\s*Pomodoro\s*<\/h1>[\s\S]*?<\/header>/);
  // header appears before the timer display in source order
  const headerIdx = pageSrc.indexOf('<header');
  const timerIdx = pageSrc.indexOf('data-testid="timer-display"');
  assert.ok(headerIdx >= 0 && timerIdx > headerIdx, 'header should come before timer in JSX');
});

test('ac-4 dark mode by default and monospaced timer font', () => {
  // dark mode default: dark background utility applied to main
  assert.match(pageSrc, /<main\b[^>]*\bbg-gray-950\b/);
  assert.match(pageSrc, /text-gray-100/);
  // monospace on timer display
  const timerBlock = pageSrc.match(/data-testid="timer-display"[\s\S]*?>/);
  assert.ok(timerBlock, 'timer display block must exist');
  assert.match(timerBlock[0], /\bfont-mono\b/);
  // global stylesheet sets color-scheme: dark
  const globalsCss = readFileSync(resolve(here, '..', '..', 'styles', 'globals.css'), 'utf8');
  assert.match(globalsCss, /color-scheme:\s*dark/);
});

test('ac-5 timer is responsive and does not break under 400px', () => {
  // clamp() scales the timer font fluidly between 4rem (under 400px) and 8rem
  assert.match(pageSrc, /text-\[clamp\(4rem,22vw,8rem\)\]/);
  // container uses flex column with padding so timer never overflows
  assert.match(pageSrc, /<main\b[^>]*\bflex-col\b/);
  assert.match(pageSrc, /\bpx-4\b/);
  // buttons wrap on narrow viewports
  assert.match(pageSrc, /\bflex-wrap\b/);
});
