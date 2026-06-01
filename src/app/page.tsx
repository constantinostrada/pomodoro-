'use client';

import { useEffect, useState } from 'react';

const INITIAL_SECONDS = 25 * 60;

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function Home(): JSX.Element {
  const [secondsLeft, setSecondsLeft] = useState<number>(INITIAL_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const handleStart = (): void => {
    setIsRunning(true);
  };

  const handlePause = (): void => {
    setIsRunning(false);
  };

  const handleReset = (): void => {
    setIsRunning(false);
    setSecondsLeft(INITIAL_SECONDS);
  };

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
      </section>
    </main>
  );
}
