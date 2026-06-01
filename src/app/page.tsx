/**
 * Pomodoro — static layout shell (T1).
 *
 * Presentation only: buttons are intentionally no-op. Future tasks wire up
 * the existing PomodoroTimer / usePomodoro stack in src/interfaces.
 */
export default function Home(): JSX.Element {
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
          25:00
        </div>

        <div className="flex w-full flex-wrap items-center justify-center gap-3 sm:gap-4">
          <button type="button" className="btn-primary min-w-[96px]">
            Start
          </button>
          <button type="button" className="btn-secondary min-w-[96px]">
            Pause
          </button>
          <button type="button" className="btn-secondary min-w-[96px]">
            Reset
          </button>
        </div>
      </section>
    </main>
  );
}
