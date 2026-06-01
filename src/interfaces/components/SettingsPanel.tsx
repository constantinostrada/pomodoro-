'use client';

/**
 * INTERFACES LAYER — React Client Component
 *
 * SettingsPanel allows the user to change timer durations and preferences.
 * Renders a collapsible form; on save, calls the provided callback.
 */

import { useState } from 'react';

import type { TimerSettingsDto } from '@/application/dtos/SessionDto';

interface SettingsPanelProps {
  settings: TimerSettingsDto | null;
  onSave: (partial: Partial<TimerSettingsDto>) => void;
}

export function SettingsPanel({ settings, onSave }: SettingsPanelProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [work, setWork] = useState<string>(String(settings?.workDurationMinutes ?? 25));
  const [shortBreak, setShortBreak] = useState<string>(
    String(settings?.shortBreakDurationMinutes ?? 5),
  );
  const [longBreak, setLongBreak] = useState<string>(
    String(settings?.longBreakDurationMinutes ?? 15),
  );
  const [interval, setIntervalVal] = useState<string>(
    String(settings?.longBreakInterval ?? 4),
  );
  const [autoStart, setAutoStart] = useState<boolean>(settings?.autoStart ?? false);

  function handleSave(): void {
    onSave({
      workDurationMinutes: Number(work),
      shortBreakDurationMinutes: Number(shortBreak),
      longBreakDurationMinutes: Number(longBreak),
      longBreakInterval: Number(interval),
      autoStart,
    });
    setOpen(false);
  }

  return (
    <div className="card">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-sm font-semibold text-gray-300 hover:text-white"
      >
        <span>⚙ Settings</span>
        <span className="text-gray-500">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          <SettingField label="Focus (min)" value={work} onChange={setWork} min={1} max={120} />
          <SettingField
            label="Short Break (min)"
            value={shortBreak}
            onChange={setShortBreak}
            min={1}
            max={30}
          />
          <SettingField
            label="Long Break (min)"
            value={longBreak}
            onChange={setLongBreak}
            min={1}
            max={60}
          />
          <SettingField
            label="Long break every N sessions"
            value={interval}
            onChange={setIntervalVal}
            min={1}
            max={10}
          />

          <label className="flex items-center gap-3 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={autoStart}
              onChange={(e) => setAutoStart(e.target.checked)}
              className="h-4 w-4 rounded border-gray-600 bg-gray-800 accent-tomato-500"
            />
            Auto-start next session
          </label>

          <button onClick={handleSave} className="btn-primary w-full">
            Save Settings
          </button>
        </div>
      )}
    </div>
  );
}

interface SettingFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  min: number;
  max: number;
}

function SettingField({ label, value, onChange, min, max }: SettingFieldProps): JSX.Element {
  return (
    <label className="flex items-center justify-between text-sm text-gray-300">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="w-16 rounded-lg border border-gray-700 bg-gray-800 px-2 py-1 text-center
                   text-sm text-gray-100 focus:border-tomato-500 focus:outline-none"
      />
    </label>
  );
}
