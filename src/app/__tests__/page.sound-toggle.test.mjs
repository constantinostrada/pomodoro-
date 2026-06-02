import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Source-level assertions matching the project convention (no jsdom available).
// The operator validates runtime audio behaviour live in the dev-server preview.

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

test('ac-1 Settings modal has a "Sonido al terminar ciclos" toggle/checkbox', () => {
  // The exact Spanish label is rendered.
  assert.ok(
    pageSrc.includes('Sonido al terminar ciclos'),
    'expected the literal label "Sonido al terminar ciclos"',
  );
  // A checkbox input exists (type="checkbox"), wired to draft state.
  const checkboxes = pageSrc.match(/<input[\s\S]*?\btype=["']checkbox["'][\s\S]*?\/>/g) ?? [];
  assert.ok(
    checkboxes.length >= 1,
    `expected ≥1 checkbox input, found ${checkboxes.length}`,
  );
  // The checkbox is bound to the draft sound state and updates it on change.
  const hasBoundCheckbox = checkboxes.some(
    (c) =>
      /checked=\{[^}]*draftSoundEnabled[^}]*\}/.test(c) &&
      /onChange=\{[^}]*setDraftSoundEnabled[^}]*\}/.test(c),
  );
  assert.ok(
    hasBoundCheckbox,
    'expected a checkbox bound to draftSoundEnabled with an onChange setting it',
  );
  // The label/checkbox lives inside the modal (rendered after the isSettingsOpen gate).
  const modalIdx = pageSrc.indexOf('isSettingsOpen &&');
  const labelIdx = pageSrc.indexOf('Sonido al terminar ciclos');
  assert.ok(
    modalIdx > 0 && labelIdx > modalIdx,
    'the sound toggle label must appear inside the settings modal block',
  );
});

test('ac-2 localStorage payload now is { work_min, break_min, sound_enabled }', () => {
  const body = extractArrowHandlerBody('handleSaveSettings');
  // Still writes to the canonical key via JSON.stringify.
  assert.match(body, /localStorage\.setItem\s*\(/, 'must call localStorage.setItem');
  assert.match(body, /JSON\.stringify\s*\(/, 'must serialise as JSON');
  // All three keys appear in the serialised payload.
  assert.match(body, /work_min\s*:/, 'payload must include work_min');
  assert.match(body, /break_min\s*:/, 'payload must include break_min');
  assert.match(body, /sound_enabled\s*:/, 'payload must include sound_enabled');
  // The sound_enabled value is the (clamped) draft / new sound state, not a
  // hard-coded boolean.
  assert.match(
    body,
    /sound_enabled\s*:\s*(?:newSound|draftSoundEnabled|soundEnabled)\b/,
    'sound_enabled must persist the user-selected value',
  );
});

test('ac-3 backward-compat: missing sound_enabled in stored payload defaults to true', () => {
  // The hydration helper must explicitly fall back to true when the stored
  // payload does not contain a boolean sound_enabled field.
  const fnMatch = pageSrc.match(
    /function\s+loadStoredSettings\s*\([^)]*\)[\s\S]*?\{([\s\S]*?)\n\}/,
  );
  assert.ok(fnMatch, 'expected a loadStoredSettings function');
  const body = fnMatch[1];
  // The default-true branch is wired through a `typeof ... === 'boolean'` check
  // (or an equivalent pattern that yields true on missing/non-boolean values).
  const hasFallback =
    /typeof\s+parsed\.sound_enabled\s*===?\s*['"]boolean['"]\s*\?\s*parsed\.sound_enabled\s*:\s*true/.test(
      body,
    ) ||
    /sound_enabled\s*=\s*[\s\S]*?:\s*true\b/.test(body);
  assert.ok(
    hasFallback,
    'loadStoredSettings must default sound_enabled to true when missing/non-boolean',
  );
  // The returned shape now includes sound_enabled.
  assert.match(
    body,
    /sound_enabled\s*:/,
    'loadStoredSettings must return a sound_enabled field',
  );
  // The StoredSettings interface declares the new field with a boolean type.
  assert.match(
    pageSrc,
    /interface\s+StoredSettings\s*\{[\s\S]*?sound_enabled\s*:\s*boolean[\s\S]*?\}/,
    'StoredSettings interface must declare sound_enabled: boolean',
  );
  // The initial useState default for soundEnabled is true (so brand-new users
  // — no localStorage entry at all — also start with sound ON).
  assert.match(
    pageSrc,
    /useState<boolean>\s*\(\s*true\s*\)/,
    'soundEnabled state must default to true',
  );
});

test('ac-4 with toggle OFF, playBeep is NOT called on cycle transitions', () => {
  const eff = findTransitionEffect();
  // Every playBeep() call inside the transition effect must sit behind a
  // soundEnabled gate — either `if (soundEnabled) playBeep()` or
  // `soundEnabled && playBeep()`.
  const playBeepCalls = eff.match(/playBeep\s*\(\s*\)/g) || [];
  assert.ok(
    playBeepCalls.length >= 2,
    `expected ≥2 playBeep() calls in transition effect, found ${playBeepCalls.length}`,
  );
  const guardedCalls =
    eff.match(
      /(?:if\s*\(\s*soundEnabled\s*\)\s*playBeep\s*\(\s*\)|soundEnabled\s*&&\s*playBeep\s*\(\s*\))/g,
    ) || [];
  assert.strictEqual(
    guardedCalls.length,
    playBeepCalls.length,
    `every playBeep() in the transition effect must be guarded by soundEnabled — guarded=${guardedCalls.length} total=${playBeepCalls.length}`,
  );
  // The effect's dep array must include soundEnabled so toggling rebinds the
  // closure and the latest value is read on transitions.
  const depMatch = eff.match(/\},\s*\[([^\]]*)\]\s*$/);
  assert.ok(depMatch, 'transition effect must have a dependency array');
  assert.match(
    depMatch[1],
    /\bsoundEnabled\b/,
    'transition-effect deps must list soundEnabled',
  );
});

test('ac-5 build + lint + typecheck are validated by the daemon smoke gate', () => {
  // Source-side preconditions for the build to succeed:
  // - The file still declares "use client" (it uses hooks).
  assert.match(pageSrc, /^['"]use client['"];/m);
  // - No raw `any` slipped in for the new field.
  assert.ok(
    !/sound_enabled\s*:\s*any\b/.test(pageSrc),
    'sound_enabled must not be typed as any',
  );
  // - The new state setter is referenced (so the variable is not dead).
  assert.match(pageSrc, /setSoundEnabled\s*\(/);
  // - The draft setter likewise (modal binding).
  assert.match(pageSrc, /setDraftSoundEnabled\s*\(/);
});
