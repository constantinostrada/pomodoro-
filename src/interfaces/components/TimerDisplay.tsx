'use client';

/**
 * INTERFACES LAYER — React Client Component
 *
 * TimerDisplay renders the countdown clock and an animated progress ring.
 * Uses only DTOs (not domain entities) as props.
 */

import { useEffect, useState, useRef } from 'react';

import type { SessionDto, TimerSettingsDto } from '@/application/dtos/SessionDto';
import type { PhaseTypeValue } from '@/domain/value-objects/PhaseType';

interface TimerDisplayProps {
  session: SessionDto | null;
  settings: TimerSettingsDto | null;
  phase: PhaseTypeValue;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1_000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function durationFromSettings(settings: TimerSettingsDto | null, phase: PhaseTypeValue): number {
  if (!settings) return 25 * 60 * 1_000;
  const map: Record<PhaseTypeValue, number> = {
    work: settings.workDurationMinutes * 60 * 1_000,
    short_break: settings.shortBreakDurationMinutes * 60 * 1_000,
    long_break: settings.longBreakDurationMinutes * 60 * 1_000,
  };
  return map[phase];
}

const RING_RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const PHASE_COLOR: Record<PhaseTypeValue, string> = {
  work: '#f83b2e',
  short_break: '#2ecc71',
  long_break: '#3498db',
};

export function TimerDisplay({ session, settings, phase }: TimerDisplayProps): JSX.Element {
  const totalMs = session
    ? session.durationMinutes * 60 * 1_000
    : durationFromSettings(settings, phase);

  // Local tick state for the countdown
  const [remainingMs, setRemainingMs] = useState<number>(totalMs);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (!session) {
      setRemainingMs(durationFromSettings(settings, phase));
      return;
    }

    setRemainingMs(session.remainingMs);

    if (session.status === 'running') {
      intervalRef.current = setInterval(() => {
        setRemainingMs((prev) => Math.max(0, prev - 1_000));
      }, 1_000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [session, settings, phase]);

  const progress = totalMs > 0 ? 1 - remainingMs / totalMs : 1;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const color = PHASE_COLOR[phase];

  return (
    <div className="flex flex-col items-center py-6">
      <div className="relative flex items-center justify-center">
        {/* SVG progress ring */}
        <svg width="220" height="220" className="-rotate-90">
          {/* Track */}
          <circle
            cx="110"
            cy="110"
            r={RING_RADIUS}
            fill="none"
            stroke="#1f2937"
            strokeWidth="8"
          />
          {/* Progress */}
          <circle
            cx="110"
            cy="110"
            r={RING_RADIUS}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>

        {/* Time label */}
        <div className="absolute flex flex-col items-center">
          <span className="font-mono text-5xl font-bold tabular-nums text-gray-100">
            {formatTime(remainingMs)}
          </span>
          <span className="mt-1 text-xs font-medium uppercase tracking-widest text-gray-500">
            {session?.status ?? 'ready'}
          </span>
        </div>
      </div>
    </div>
  );
}
