'use client';

import { useEffect, useState } from 'react';

const INITIAL_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

type Mode = 'work' | 'break';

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
    } else {
      setMode('work');
      setSecondsLeft(INITIAL_SECONDS);
    }
  }, [secondsLeft, isRunning, mode]);

  const handleStart = (): void => {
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
  };

  const modeLabel = mode === 'work' ? 'Work' : 'Break';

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
          className="font-mono font-bold tabular-nums tracking-tight text-gray-100 text-center
                     text-[clamp(4rem,22vw,8rem)] leading-none"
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
