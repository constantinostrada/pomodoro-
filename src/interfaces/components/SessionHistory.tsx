'use client';

/**
 * INTERFACES LAYER — React Client Component
 *
 * SessionHistory displays the last N sessions in a compact table.
 * Receives SessionDto[] — no domain objects.
 */

import { useState } from 'react';

import type { SessionDto } from '@/application/dtos/SessionDto';

interface SessionHistoryProps {
  sessions: SessionDto[];
}

const PHASE_LABEL: Record<string, string> = {
  work: '🍅 Focus',
  short_break: '☕ Short',
  long_break: '🛌 Long',
};

const STATUS_STYLE: Record<string, string> = {
  completed: 'text-green-400',
  cancelled: 'text-gray-500 line-through',
  running: 'text-tomato-400',
  paused: 'text-yellow-400',
  idle: 'text-gray-400',
};

export function SessionHistory({ sessions }: SessionHistoryProps): JSX.Element {
  const [visible, setVisible] = useState(false);
  const recent = sessions.slice(0, 10);

  if (sessions.length === 0) {
    return (
      <p className="text-center text-xs text-gray-600">
        No sessions yet — start your first Pomodoro!
      </p>
    );
  }

  return (
    <div className="card">
      <button
        onClick={() => setVisible((v) => !v)}
        className="flex w-full items-center justify-between text-sm font-semibold text-gray-300 hover:text-white"
      >
        <span>📋 History ({sessions.length})</span>
        <span className="text-gray-500">{visible ? '▲' : '▼'}</span>
      </button>

      {visible && (
        <div className="mt-4 overflow-hidden rounded-lg ring-1 ring-gray-800">
          <table className="w-full text-xs text-gray-400">
            <thead className="bg-gray-800 text-gray-500">
              <tr>
                <th className="px-3 py-2 text-left">Phase</th>
                <th className="px-3 py-2 text-left">Duration</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-left">Started</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((s) => (
                <tr key={s.id} className="border-t border-gray-800 hover:bg-gray-800/50">
                  <td className="px-3 py-2">{PHASE_LABEL[s.phase] ?? s.phase}</td>
                  <td className="px-3 py-2">{s.durationMinutes}m</td>
                  <td className={`px-3 py-2 font-medium ${STATUS_STYLE[s.status] ?? ''}`}>
                    {s.status}
                  </td>
                  <td className="px-3 py-2">
                    {s.startedAt ? new Date(s.startedAt).toLocaleTimeString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
