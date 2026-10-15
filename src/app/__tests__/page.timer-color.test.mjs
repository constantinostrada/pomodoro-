import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Same source-shape convention as page.modes / page.notifications:
// no jsdom / TS runner here, so each AC is verified by asserting that
// the structural shape of page.tsx implements the requirement. The
// operator validates the rendered colors in the dev-server preview.

function findTimerDisplayClassName() {
  // The timer-display element's className is the template-string that
  // contains the flashClass interpolation — extract that template so
  // tests can reason about what classes the timer node will receive.
  const idx = pageSrc.indexOf('data-testid="timer-display"');
  assert.ok(idx > 0, 'expected a timer-display element');
  const after = pageSrc.slice(idx);
  const m = after.match(/className=\{`([\s\S]*?)`\}/);
  assert.ok(m, 'expected timer-display className to be a template string');
  return m[1];
}

function findModeLabelClassName() {
  const idx = pageSrc.indexOf('data-testid="mode-label"');
  assert.ok(idx > 0, 'expected a mode-label element');
  const after = pageSrc.slice(idx);
  // mode-label uses a plain string className, not a template.
  const m = after.match(/className="([^"]+)"/);
  assert.ok(m, 'expected mode-label className to be a plain string');
  return m[1];
}

test('ac-1 work mode renders the timer in a green Tailwind text-color', () => {
  // A mode-driven color class exists and chooses a green token for "work".
  assert.match(
    pageSrc,
    /mode\s*===?\s*['"]work['"]\s*\?\s*['"]text-emerald-\d{2,3}['"]/,
    'expected a ternary `mode === "work" ? "text-emerald-NNN" : ...` for the timer color',
  );
  // That color class must actually reach the timer-display node.
  const timerClass = findTimerDisplayClassName();
  // The class is composed via the flashClass interpolation. Either the
  // green token appears directly OR the helper variable that resolves to
  // it (modeColorClass / flashClass) appears in the template.
  assert.ok(
    /flashClass|modeColorClass|text-emerald-\d{2,3}/.test(timerClass),
    'timer-display className must include the mode-driven color (flashClass / modeColorClass / text-emerald-NNN)',
  );
});

test('ac-2 break mode renders the timer in a red Tailwind text-color', () => {
  // The same ternary picks a red token (rose / red) for the "break" mode.
  assert.match(
    pageSrc,
    /mode\s*===?\s*['"]work['"]\s*\?\s*['"]text-emerald-\d{2,3}['"]\s*:\s*['"]text-(?:rose|red)-\d{2,3}['"]/,
    'expected `mode === "work" ? "text-emerald-NNN" : "text-rose-NNN"` (or red-NNN)',
  );
});

test('ac-3 mode label stays gray — only the timer changes color', () => {
  // The mode-label className still uses the gray text token established by
  // T3 (text-gray-400) — no green/red color tokens are applied to it.
  const labelClass = findModeLabelClassName();
  assert.match(
    labelClass,
    /\btext-gray-400\b/,
    'mode-label must keep text-gray-400 (rest of UI unchanged)',
  );
  assert.ok(
    !/text-emerald-\d{2,3}/.test(labelClass),
    'mode-label must NOT pick up the green mode color',
  );
  assert.ok(
    !/text-rose-\d{2,3}|text-red-\d{2,3}/.test(labelClass),
    'mode-label must NOT pick up the red mode color',
  );
  // The buttons / counter still reference their existing tokens —
  // there is no global text-emerald/text-rose override on <main>.
  const mainOpen = pageSrc.match(/<main\s[^>]*className="([^"]+)"/);
  assert.ok(mainOpen, 'expected the root <main> element with a className');
  assert.ok(
    !/text-emerald-\d{2,3}|text-rose-\d{2,3}/.test(mainOpen[1]),
    'root <main> must not force the green/red color on every descendant',
  );
});

test('ac-4 color flip on mode change is immediate — no required new animation', () => {
  // The mode-color class itself must be a plain Tailwind text-color, with
  // NO animate-* / blocking transition class baked into it. (The pre-
  // existing animate-pulse only fires during the 1s flash on phase
  // transition; the steady-state mode color must be plain.)
  const m = pageSrc.match(
    /mode\s*===?\s*['"]work['"]\s*\?\s*['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/,
  );
  assert.ok(m, 'expected the mode-color ternary');
  // Pick the pair that contains the emerald/rose color tokens (avoid the
  // pre-existing modeLabel ternary which yields the "Work"/"Break" strings).
  let workClass, breakClass;
  const re = /mode\s*===?\s*['"]work['"]\s*\?\s*['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g;
  for (const match of pageSrc.matchAll(re)) {
    if (/text-emerald|text-rose|text-red/.test(match[1] + match[2])) {
      workClass = match[1];
      breakClass = match[2];
      break;
    }
  }
  assert.ok(workClass && breakClass, 'expected a mode-driven color ternary');
  for (const cls of [workClass, breakClass]) {
    assert.ok(
      !/animate-/.test(cls),
      `mode-color class must not include an animate-* utility (got "${cls}")`,
    );
    assert.ok(
      !/duration-\d/.test(cls),
      `mode-color class must not include a duration-* delay (got "${cls}")`,
    );
  }
});

test('ac-5 new code follows the project TypeScript conventions (no any / unsafe cast)', () => {
  // AC5 asks that build passes lint + typecheck. The new edit only adds
  // a `const modeColorClass = mode === 'work' ? ... : ...;` derivation,
  // which must follow the same patterns the rest of page.tsx already uses
  // (no `any`, no `as`, no `// @ts-ignore`). If those forbidden patterns
  // existed they would surface as new lint/tsc errors.
  const block = pageSrc.match(
    /const\s+modeColorClass\s*=\s*mode\s*===?\s*['"]work['"]\s*\?\s*['"][^'"]+['"]\s*:\s*['"][^'"]+['"]\s*;/,
  );
  assert.ok(block, 'expected a `const modeColorClass = ...` declaration');
  assert.ok(
    !/:\s*any\b/.test(block[0]),
    'modeColorClass declaration must not use the `any` type',
  );
  assert.ok(
    !/\bas\s+\w/.test(block[0]),
    'modeColorClass declaration must not use an `as` cast',
  );
  assert.ok(
    !/@ts-ignore|@ts-expect-error/.test(block[0]),
    'modeColorClass declaration must not silence the TypeScript compiler',
  );
  // The flashClass ternary must still fall through to a string-valued
  // branch (modeColorClass or a literal class) so its inferred type stays
  // `string` — no undefined / null breaks downstream className templating.
  const flashClass = pageSrc.match(
    /const\s+flashClass\s*=[\s\S]*?;\s*\n/,
  );
  assert.ok(flashClass, 'expected the flashClass declaration');
  assert.ok(
    /modeColorClass|text-\w+-\d{2,3}|text-gray-\d{2,3}/.test(flashClass[0]),
    'flashClass fall-through must resolve to a string-valued class token',
  );
});
