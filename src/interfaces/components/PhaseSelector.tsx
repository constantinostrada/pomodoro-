'use client';

/**
 * INTERFACES LAYER — React Client Component
 *
 * PhaseSelector renders the three phase tabs (Work / Short Break / Long Break).
 */

import type { PhaseTypeValue } from '@/domain/value-objects/PhaseType';

interface PhaseSelectorProps {
  current: PhaseTypeValue;
  onChange: (phase: PhaseTypeValue) => void;
}

const PHASES: { value: PhaseTypeValue; label: string }[] = [
  { value: 'work', label: 'Focus' },
  { value: 'short_break', label: 'Short Break' },
  { value: 'long_break', label: 'Long Break' },
];

const ACTIVE_STYLES: Record<PhaseTypeValue, string> = {
  work: 'bg-tomato-500 text-white',
  short_break: 'bg-phase-shortBreak text-white',
  long_break: 'bg-phase-longBreak text-white',
};

export function PhaseSelector({ current, onChange }: PhaseSelectorProps): JSX.Element {
  return (
    <div className="flex rounded-xl bg-gray-900 p-1 ring-1 ring-gray-800">
      {PHASES.map(({ value, label }) => (
        <button
          key={value}
          onClick={() => onChange(value)}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all duration-200 ${
            current === value
              ? ACTIVE_STYLES[value]
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
