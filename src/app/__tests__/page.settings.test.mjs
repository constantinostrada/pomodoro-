import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(resolve(here, '..', 'page.tsx'), 'utf8');

// Source-level assertions, same convention as the other test files in this
// directory: no jsdom available, so each AC is verified by asserting the
// structural shape of page.tsx. The operator validates runtime behaviour live.

function extractArrowHandlerBody(name) {
  const re = new RegExp(
    `const\\s+${name}\\s*=\\s*\\([^)]*\\)[^=]*=>\\s*\\{([\\s\\S]*?)\\};`,
  );
  const m = pageSrc.match(re);
  assert.ok(m, `expected an arrow handler named ${name}`);
  return m[1];
}

test('ac-1 Settings button opens a modal with Work + Break duration inputs', () => {
  // Gear emoji label exists.
  assert.ok(pageSrc.includes('⚙️'), 'expected ⚙️ emoji on the Settings button');
  // Settings button is a real <button> with onClick.
  const settingsBtn = pageSrc.match(/<button[\s\S]*?Settings[\s\S]*?<\/button>/);
  assert.ok(settingsBtn, 'expected a Settings button');
  assert.match(settingsBtn[0], /onClick=\{[^}]*\}/, 'Settings must have onClick');
  // The modal body is conditionally rendered when settings are open.
  assert.match(pageSrc, /isSettingsOpen\s*&&/, 'modal must be gated on isSettingsOpen');
  // Both labelled inputs render inside the source.
  assert.ok(
    pageSrc.includes('Work duration (min)'),
    'expected label "Work duration (min)"',
  );
  assert.ok(
    pageSrc.includes('Break duration (min)'),
    'expected label "Break duration (min)"',
  );
  // Two number inputs exist.
  const numberInputs = pageSrc.match(/<input[\s\S]*?\btype=["']number["'][\s\S]*?\/>/g) ?? [];
  assert.ok(
    numberInputs.length >= 2,
    `expected ≥2 number inputs, found ${numberInputs.length}`,
  );
});

test('ac-2 defaults 25 / 5 and inputs accept range 1–90', () => {
  // Default constants exist at module scope with the spec values.
  assert.match(pageSrc, /DEFAULT_WORK_MIN\s*=\s*25\b/);
  assert.match(pageSrc, /DEFAULT_BREAK_MIN\s*=\s*5\b/);
  // The two number inputs declare min=1 and max=90 as HTML5 range bounds.
  const numberInputs = pageSrc.match(/<input[\s\S]*?\btype=["']number["'][\s\S]*?\/>/g) ?? [];
  assert.ok(numberInputs.length >= 2, 'expected ≥2 number inputs');
  for (const inp of numberInputs.slice(0, 2)) {
    assert.match(inp, /\bmin=["']?1["']?/, 'input min must be 1');
    assert.match(inp, /\bmax=["']?90["']?/, 'input max must be 90');
  }
  // Save-side clamp also enforces the range.
  assert.match(pageSrc, /MIN_DURATION_MIN\s*=\s*1\b/);
  assert.match(pageSrc, /MAX_DURATION_MIN\s*=\s*90\b/);
});

test('ac-3 Save persists { work_min, break_min } to localStorage and timer adopts new values on next reset', () => {
  // localStorage key is the exact one the spec requires.
  assert.ok(
    pageSrc.includes("'pomodoro_settings'") || pageSrc.includes('"pomodoro_settings"'),
    'expected literal key "pomodoro_settings"',
  );
  assert.match(pageSrc, /SETTINGS_STORAGE_KEY\s*=\s*['"]pomodoro_settings['"]/);
  // Save handler writes a JSON object containing both required keys.
  const body = extractArrowHandlerBody('handleSaveSettings');
  assert.match(body, /localStorage\.setItem\s*\(/, 'must call localStorage.setItem');
  assert.match(body, /JSON\.stringify\s*\(/, 'must serialise as JSON');
  assert.match(body, /work_min\s*:/, 'payload must include work_min');
  assert.match(body, /break_min\s*:/, 'payload must include break_min');
  // The dynamic durations are computed from state — so the NEXT reset (and
  // the next auto-transition) picks up the new values automatically.
  assert.match(pageSrc, /INITIAL_SECONDS\s*=\s*workMin\s*\*\s*60/);
  assert.match(pageSrc, /BREAK_SECONDS\s*=\s*breakMin\s*\*\s*60/);
  // handleReset reuses the dynamic INITIAL_SECONDS token.
  const reset = extractArrowHandlerBody('handleReset');
  assert.match(
    reset,
    /setSecondsLeft\s*\(\s*INITIAL_SECONDS\s*\)/,
    'Reset must use the (now dynamic) INITIAL_SECONDS so new values apply',
  );
});

test('ac-4 settings hydrate from localStorage on page load', () => {
  // A getItem call against the pomodoro_settings key exists.
  assert.match(
    pageSrc,
    /localStorage\.getItem\s*\(\s*SETTINGS_STORAGE_KEY\s*\)|localStorage\.getItem\s*\(\s*['"]pomodoro_settings['"]\s*\)/,
    'must read pomodoro_settings from localStorage',
  );
  // JSON parsing is performed during hydration.
  assert.match(pageSrc, /JSON\.parse\s*\(/);
  // The hydration uses setWorkMin / setBreakMin to apply persisted values.
  assert.match(pageSrc, /setWorkMin\s*\(/);
  assert.match(pageSrc, /setBreakMin\s*\(/);
  // A mount-only useEffect (empty dep array) handles hydration.
  const hydrationEffect = pageSrc.match(
    /useEffect\(\s*\(\)\s*=>\s*\{[\s\S]*?loadStoredSettings[\s\S]*?\},\s*\[\s*\]\s*\)/,
  );
  assert.ok(
    hydrationEffect,
    'expected a useEffect(() => { ... loadStoredSettings ... }, []) for hydration',
  );
});

test('ac-5 modal has a "Reset to defaults" button wired to a handler', () => {
  // The exact label appears on a <button> with onClick.
  const btn = pageSrc.match(/<button[\s\S]*?Reset to defaults[\s\S]*?<\/button>/);
  assert.ok(btn, 'expected a "Reset to defaults" button');
  assert.match(btn[0], /onClick=\{[^}]*\}/, 'Reset to defaults must have onClick');
  // The handler restores the modal draft inputs to the DEFAULT_* constants.
  const body = extractArrowHandlerBody('handleResetToDefaults');
  assert.match(body, /setDraftWorkMin\s*\(\s*DEFAULT_WORK_MIN\s*\)/);
  assert.match(body, /setDraftBreakMin\s*\(\s*DEFAULT_BREAK_MIN\s*\)/);
});
