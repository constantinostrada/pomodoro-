/**
 * Home page — renders the Pomodoro timer.
 * This is a Server Component; interactive logic lives in client components.
 */

import { PomodoroTimer } from '@/interfaces/components/PomodoroTimer';

export default function HomePage(): JSX.Element {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <header className="mb-12 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-tomato-500">🍅 Pomodoro</h1>
        <p className="mt-2 text-sm text-gray-400">Focus · Rest · Repeat</p>
      </header>

      <PomodoroTimer />

      <footer className="mt-16 text-center text-xs text-gray-600">
        Built with Next.js · TypeScript · Tailwind CSS · Clean Architecture
      </footer>
    </main>
  );
}
