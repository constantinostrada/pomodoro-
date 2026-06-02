'use client';

import { useEffect, useRef, useState } from 'react';

const INITIAL_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const BEEP_DURATION_SECONDS = 0.3;
const FLASH_DURATION_MS = 1000;

type Mode = 'work' | 'break';
type FlashColor = 'emerald' | 'amber' | null;

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function Home(): JSX.Element {
  const [secondsLeft, setSecondsLeft] = useState<number>(INITIAL_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [mode, setMode] = useState<Mode>('work');
  const [pomodorosCompleted, setPomodorosCompleted] = useState<number>(0);
  const [flashColor, setFlashColor] = useState<FlashColor>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const flashTimeoutRef = useRef<number | null>(null);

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
      playBeep();
      triggerFlash('amber');
      sendNotification('Work done — break time');
    } else {
      setMode('work');
      setSecondsLeft(INITIAL_SECONDS);
      playBeep();
      triggerFlash('emerald');
      sendNotification('Break over — back to work');
    }
  }, [secondsLeft, isRunning, mode]);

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

  const modeLabel = mode === 'work' ? 'Work' : 'Break';

  const flashClass =
    flashColor === 'emerald'
      ? 'animate-pulse text-emerald-400'
      : flashColor === 'amber'
        ? 'animate-pulse text-amber-400'
        : 'text-gray-100';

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
        </div>

        <p
          data-testid="pomodoros-completed"
          className="text-sm text-gray-400"
        >
          Pomodoros: <span className="font-semibold text-gray-100">{pomodorosCompleted}</span>
        </p>
      </section>
    </main>
  );
}
