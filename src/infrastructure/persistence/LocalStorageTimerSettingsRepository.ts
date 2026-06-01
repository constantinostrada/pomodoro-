/**
 * INFRASTRUCTURE LAYER — Repository Implementation
 *
 * LocalStorageTimerSettingsRepository persists TimerSettings in the browser's
 * localStorage. Falls back to sensible defaults when nothing is stored yet.
 *
 * process.env usage is intentional and allowed in this layer.
 *
 * Allowed imports: domain/, application/, infrastructure/
 */

import { TimerSettings } from '@/domain/entities/TimerSettings';
import type { ITimerSettingsRepository } from '@/domain/repositories/ITimerSettingsRepository';
import { Duration } from '@/domain/value-objects/Duration';

const STORAGE_KEY = 'pomodoro:settings';

interface SettingsRecord {
  workDurationMinutes: number;
  shortBreakDurationMinutes: number;
  longBreakDurationMinutes: number;
  longBreakInterval: number;
  autoStart: boolean;
}

const DEFAULTS: SettingsRecord = {
  workDurationMinutes: 25,
  shortBreakDurationMinutes: 5,
  longBreakDurationMinutes: 15,
  longBreakInterval: 4,
  autoStart: false,
};

function toTimerSettings(record: SettingsRecord): TimerSettings {
  return TimerSettings.reconstitute({
    workDuration: Duration.fromMinutes(record.workDurationMinutes),
    shortBreakDuration: Duration.fromMinutes(record.shortBreakDurationMinutes),
    longBreakDuration: Duration.fromMinutes(record.longBreakDurationMinutes),
    longBreakInterval: record.longBreakInterval,
    autoStart: record.autoStart,
  });
}

export class LocalStorageTimerSettingsRepository implements ITimerSettingsRepository {
  async load(): Promise<TimerSettings> {
    if (typeof window === 'undefined') {
      // SSR context — return defaults without touching localStorage
      return toTimerSettings(DEFAULTS);
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return toTimerSettings(DEFAULTS);

      const parsed = JSON.parse(raw) as Partial<SettingsRecord>;
      const merged: SettingsRecord = { ...DEFAULTS, ...parsed };
      return toTimerSettings(merged);
    } catch {
      // Corrupt storage — return defaults
      return toTimerSettings(DEFAULTS);
    }
  }

  async save(settings: TimerSettings): Promise<void> {
    if (typeof window === 'undefined') return;

    const record: SettingsRecord = {
      workDurationMinutes: settings.workDuration.minutes,
      shortBreakDurationMinutes: settings.shortBreakDuration.minutes,
      longBreakDurationMinutes: settings.longBreakDuration.minutes,
      longBreakInterval: settings.longBreakInterval,
      autoStart: settings.autoStart,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  }
}
