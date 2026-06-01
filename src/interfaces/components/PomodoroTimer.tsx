'use client';

/**
 * INTERFACES LAYER — React Client Component
 *
 * PomodoroTimer is the root interactive UI component.
 * It coordinates child components and calls the API (via the session hook).
 * NO business logic lives here — all rules are enforced by the domain.
 *
 * Allowed imports: application/ DTOs, interfaces/ components & hooks
 */

import { useCallback } from 'react';

import { PhaseSelector } from './PhaseSelector';
import { TimerDisplay } from './TimerDisplay';
import { TimerControls } from './TimerControls';
import { SessionHistory } from './SessionHistory';
import { SettingsPanel } from './SettingsPanel';
import { usePomodoro } from '../hooks/usePomodoro';

export function PomodoroTimer(): JSX.Element {
  const {
    currentSession,
    sessions,
    settings,
    phase,
    isLoading,
    error,
    handleStart,
    handlePause,
    handleResume,
    handleComplete,
    handlePhaseChange,
    handleSettingsChange,
  } = usePomodoro();

  const handleToggle = useCallback(() => {
    if (!currentSession) {
      void handleStart();
    } else if (currentSession.status === 'running') {
      void handlePause();
    } else if (currentSession.status === 'paused') {
      void handleResume();
    }
  }, [currentSession, handleStart, handlePause, handleResume]);

  const phaseColor =
    phase === 'work'
      ? 'border-tomato-500'
      : phase === 'short_break'
        ? 'border-phase-shortBreak'
        : 'border-phase-longBreak';

  return (
    <div className="w-full max-w-md space-y-6">
      {/* Phase tabs */}
      <PhaseSelector current={phase} onChange={handlePhaseChange} />

      {/* Main timer card */}
      <div className={`card border-t-4 ${phaseColor}`}>
        <TimerDisplay
          session={currentSession}
          settings={settings}
          phase={phase}
        />

        <TimerControls
          session={currentSession}
          isLoading={isLoading}
          onToggle={handleToggle}
          onComplete={() => void handleComplete()}
        />

        {error && (
          <p className="mt-4 rounded-lg bg-red-900/30 px-4 py-2 text-center text-xs text-red-400">
            {error}
          </p>
        )}
      </div>

      {/* Settings */}
      <SettingsPanel settings={settings} onSave={handleSettingsChange} />

      {/* History */}
      <SessionHistory sessions={sessions} />
    </div>
  );
}
