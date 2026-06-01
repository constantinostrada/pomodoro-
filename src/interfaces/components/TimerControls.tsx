'use client';

/**
 * INTERFACES LAYER — React Client Component
 *
 * TimerControls renders the action buttons (Start / Pause / Resume / Complete).
 * Receives callbacks from the parent — no logic here.
 */

import type { SessionDto } from '@/application/dtos/SessionDto';

interface TimerControlsProps {
  session: SessionDto | null;
  isLoading: boolean;
  onToggle: () => void;
  onComplete: () => void;
}

export function TimerControls({
  session,
  isLoading,
  onToggle,
  onComplete,
}: TimerControlsProps): JSX.Element {
  const isRunning = session?.status === 'running';
  const isPaused = session?.status === 'paused';
  const isFinished = session?.status === 'completed' || session?.status === 'cancelled';
  const hasActiveSession = session && !isFinished;

  const toggleLabel = isLoading
    ? '…'
    : !session || isFinished
      ? 'Start'
      : isRunning
        ? 'Pause'
        : 'Resume';

  return (
    <div className="flex items-center justify-center gap-4">
      <button
        onClick={onToggle}
        disabled={isLoading}
        className="btn-primary min-w-[120px] text-base"
      >
        {toggleLabel}
      </button>

      {hasActiveSession && (isRunning || isPaused) && (
        <button
          onClick={onComplete}
          disabled={isLoading}
          className="btn-secondary"
          title="Mark session as complete"
        >
          ✓ Done
        </button>
      )}
    </div>
  );
}
