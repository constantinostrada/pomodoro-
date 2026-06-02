'use client';

import { useEffect, useRef, useState } from 'react';

const DEFAULT_WORK_MIN = 25;
const DEFAULT_BREAK_MIN = 5;
const MIN_DURATION_MIN = 1;
const MAX_DURATION_MIN = 90;
const SETTINGS_STORAGE_KEY = 'pomodoro_settings';
const BEEP_DURATION_SECONDS = 0.3;
const FLASH_DURATION_MS = 1000;

type Mode = 'work' | 'break';
type FlashColor = 'emerald' | 'amber' | null;

interface StoredSettings {
  work_min: number;
  break_min: number;
  sound_enabled: boolean;
}

function clampMinutes(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_WORK_MIN;
  const rounded = Math.round(n);
  return Math.min(MAX_DURATION_MIN, Math.max(MIN_DURATION_MIN, rounded));
}

function loadStoredSettings(): StoredSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    const work = clampMinutes(Number(parsed.work_min));
    const brk = clampMinutes(Number(parsed.break_min));
    // Backward-compat: pre-Tβ entries have no sound_enabled — default to true.
    const sound =
      typeof parsed.sound_enabled === 'boolean' ? parsed.sound_enabled : true;
    return { work_min: work, break_min: brk, sound_enabled: sound };
  } catch {
    return null;
  }
}

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function Home(): JSX.Element {
  const [workMin, setWorkMin] = useState<number>(DEFAULT_WORK_MIN);
  const [breakMin, setBreakMin] = useState<number>(DEFAULT_BREAK_MIN);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [mode, setMode] = useState<Mode>('work');
  const [pomodorosCompleted, setPomodorosCompleted] = useState<number>(0);
  const [flashColor, setFlashColor] = useState<FlashColor>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [draftWorkMin, setDraftWorkMin] = useState<number>(DEFAULT_WORK_MIN);
  const [draftBreakMin, setDraftBreakMin] = useState<number>(DEFAULT_BREAK_MIN);
  const [draftSoundEnabled, setDraftSoundEnabled] = useState<boolean>(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const flashTimeoutRef = useRef<number | null>(null);

  // Dynamic durations derived from current (possibly persisted) settings.
  // Named INITIAL_SECONDS / BREAK_SECONDS so existing tests + handlers keep
  // referring to a single token while the value tracks user-chosen minutes.
  const INITIAL_SECONDS = workMin * 60;
  const BREAK_SECONDS = breakMin * 60;

  const cleanupBeep = (): void => {
    const osc = oscillatorRef.current;
    if (osc) {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
      try {
        osc.disconnect();
      } catch {
        // already disconnected
      }
      oscillatorRef.current = null;
    }
  };

  const playBeep = (): void => {
    if (typeof window === 'undefined') return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    // Stop any previous beep so rapid transitions / resets do not stack sounds.
    cleanupBeep();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.2;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + BEEP_DURATION_SECONDS);
    osc.onended = (): void => {
      if (oscillatorRef.current === osc) {
        oscillatorRef.current = null;
      }
      try {
        osc.disconnect();
      } catch {
        // already disconnected
      }
    };
    oscillatorRef.current = osc;
  };

  const clearFlash = (): void => {
    if (flashTimeoutRef.current !== null) {
      clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = null;
    }
    setFlashColor(null);
  };

  const triggerFlash = (color: Exclude<FlashColor, null>): void => {
    if (flashTimeoutRef.current !== null) {
      clearTimeout(flashTimeoutRef.current);
      flashTimeoutRef.current = null;
    }
    setFlashColor(color);
    flashTimeoutRef.current = window.setTimeout(() => {
      setFlashColor(null);
      flashTimeoutRef.current = null;
    }, FLASH_DURATION_MS);
  };

  const sendNotification = (text: string): void => {
    if (typeof window === 'undefined') return;
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (document.hasFocus()) return;
    try {
      new Notification(text);
    } catch {
      // some browsers throw if constructor is invoked from a non-secure context
    }
  };

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft > 0) return;
    if (mode === 'work') {
      setPomodorosCompleted((c) => c + 1);
      setMode('break');
      setSecondsLeft(BREAK_SECONDS);
      if (soundEnabled) playBeep();
      triggerFlash('amber');
      sendNotification('Work done — break time');
    } else {
      setMode('work');
      setSecondsLeft(INITIAL_SECONDS);
      if (soundEnabled) playBeep();
      triggerFlash('emerald');
      sendNotification('Break over — back to work');
    }
  }, [secondsLeft, isRunning, mode, INITIAL_SECONDS, BREAK_SECONDS, soundEnabled]);

  useEffect(() => {
    return () => {
      cleanupBeep();
      if (flashTimeoutRef.current !== null) {
        clearTimeout(flashTimeoutRef.current);
        flashTimeoutRef.current = null;
      }
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch {
          // already closed
        }
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Hydrate settings from localStorage on mount so reloads persist.
  useEffect(() => {
    const stored = loadStoredSettings();
    if (!stored) return;
    setWorkMin(stored.work_min);
    setBreakMin(stored.break_min);
    setSoundEnabled(stored.sound_enabled);
    setDraftWorkMin(stored.work_min);
    setDraftBreakMin(stored.break_min);
    setDraftSoundEnabled(stored.sound_enabled);
    // Only realign the displayed countdown if the user has not started yet
    // (idle work state) — otherwise an in-progress cycle would jump.
    setSecondsLeft((current) =>
      current === 25 * 60 ? stored.work_min * 60 : current,
    );
  }, []);

  const handleStart = (): void => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {
        // user-denied or unsupported — silent fallback
      });
    }
    setIsRunning(true);
  };

  const handlePause = (): void => {
    setIsRunning(false);
  };

  const handleReset = (): void => {
    setIsRunning(false);
    setMode('work');
    setSecondsLeft(INITIAL_SECONDS);
    setPomodorosCompleted(0);
    cleanupBeep();
    clearFlash();
  };

  const handleSkip = (): void => {
    if (mode === 'work') {
      setMode('break');
      setSecondsLeft(BREAK_SECONDS);
    } else {
      setMode('work');
      setSecondsLeft(INITIAL_SECONDS);
    }
  };

  const handleOpenSettings = (): void => {
    setDraftWorkMin(workMin);
    setDraftBreakMin(breakMin);
    setDraftSoundEnabled(soundEnabled);
    setIsSettingsOpen(true);
  };

  const handleCloseSettings = (): void => {
    setIsSettingsOpen(false);
  };

  const handleSaveSettings = (): void => {
    const newWork = clampMinutes(draftWorkMin);
    const newBreak = clampMinutes(draftBreakMin);
    const newSound = draftSoundEnabled;
    setWorkMin(newWork);
    setBreakMin(newBreak);
    setSoundEnabled(newSound);
    setDraftWorkMin(newWork);
    setDraftBreakMin(newBreak);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify({
            work_min: newWork,
            break_min: newBreak,
            sound_enabled: newSound,
          }),
        );
      } catch {
        // quota / disabled storage — silent fallback
      }
    }
    setIsSettingsOpen(false);
  };

  const handleResetToDefaults = (): void => {
    setDraftWorkMin(DEFAULT_WORK_MIN);
    setDraftBreakMin(DEFAULT_BREAK_MIN);
    setDraftSoundEnabled(true);
  };

  const modeLabel = mode === 'work' ? 'Work' : 'Break';

  const modeColorClass =
    mode === 'work' ? 'text-emerald-400' : 'text-rose-400';

  const flashClass =
    flashColor === 'emerald'
      ? 'animate-pulse text-emerald-400'
      : flashColor === 'amber'
        ? 'animate-pulse text-amber-400'
        : modeColorClass;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-950 px-4 py-10 text-gray-100">
      <header className="mb-10 sm:mb-12">
        <h1 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          Pomodoro
        </h1>
      </header>

      <section
        aria-label="Timer"
        className="flex w-full max-w-md flex-col items-center gap-8"
      >
        <p
          data-testid="mode-label"
          className="text-sm font-semibold uppercase tracking-[0.3em] text-gray-400"
        >
          {modeLabel}
        </p>

        <div
          data-testid="timer-display"
          data-flash={flashColor ?? ''}
          className={`font-mono font-bold tabular-nums tracking-tight ${flashClass} text-center
                     text-[clamp(4rem,22vw,8rem)] leading-none transition-colors`}
        >
          {formatTime(secondsLeft)}
        </div>

        <div className="flex w-full flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleStart}
            className="btn-primary min-w-[96px]"
          >
            Start
          </button>
          <button
            type="button"
            onClick={handlePause}
            className="btn-secondary min-w-[96px]"
          >
            Pause
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="btn-secondary min-w-[96px]"
          >
            Reset
          </button>
          {isRunning && (
            <button
              type="button"
              onClick={handleSkip}
              data-testid="skip-button"
              className="btn-secondary min-w-[96px]"
            >
              Saltar
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenSettings}
            data-testid="settings-button"
            aria-label="Open settings"
            className="btn-secondary min-w-[96px]"
          >
            ⚙️ Settings
          </button>
        </div>

        <p
          data-testid="pomodoros-completed"
          className="text-sm text-gray-400"
        >
          Pomodoros: <span className="font-semibold text-gray-100">{pomodorosCompleted}</span>
        </p>
      </section>

      {isSettingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
          data-testid="settings-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm rounded-lg bg-gray-900 p-6 shadow-xl ring-1 ring-gray-800">
            <h2 id="settings-title" className="mb-4 text-lg font-semibold">
              Settings
            </h2>
            <div className="space-y-4">
              <label className="block">
                <span className="block text-sm text-gray-300">Work duration (min)</span>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={draftWorkMin}
                  onChange={(e) => setDraftWorkMin(Number(e.target.value))}
                  data-testid="settings-work-input"
                  className="mt-1 w-full rounded-md bg-gray-800 px-3 py-2 text-gray-100 ring-1 ring-gray-700 focus:outline-none focus:ring-emerald-500"
                />
              </label>
              <label className="block">
                <span className="block text-sm text-gray-300">Break duration (min)</span>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={draftBreakMin}
                  onChange={(e) => setDraftBreakMin(Number(e.target.value))}
                  data-testid="settings-break-input"
                  className="mt-1 w-full rounded-md bg-gray-800 px-3 py-2 text-gray-100 ring-1 ring-gray-700 focus:outline-none focus:ring-emerald-500"
                />
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draftSoundEnabled}
                  onChange={(e) => setDraftSoundEnabled(e.target.checked)}
                  data-testid="settings-sound-toggle"
                  className="h-4 w-4 rounded border-gray-700 bg-gray-800 text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-sm text-gray-300">Sonido al terminar ciclos</span>
              </label>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleResetToDefaults}
                className="btn-secondary"
              >
                Reset to defaults
              </button>
              <button
                type="button"
                onClick={handleCloseSettings}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="btn-primary"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
