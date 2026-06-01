/**
 * DOMAIN LAYER — Entity
 *
 * TimerSettings holds user-configurable durations for each phase
 * and the long-break interval (number of pomodoros before a long break).
 *
 * Allowed imports: domain/ only.
 */

import type { Duration } from '../value-objects/Duration';
import { DomainError } from '../errors/DomainError';

export interface TimerSettingsProps {
  workDuration: Duration;
  shortBreakDuration: Duration;
  longBreakDuration: Duration;
  /** Number of work sessions before a long break (must be ≥ 1) */
  longBreakInterval: number;
  /** Whether to auto-start the next session after one finishes */
  autoStart: boolean;
}

export class TimerSettings {
  private readonly _props: TimerSettingsProps;

  private constructor(props: TimerSettingsProps) {
    this._props = { ...props };
  }

  static create(props: TimerSettingsProps): TimerSettings {
    if (props.longBreakInterval < 1) {
      throw new DomainError('longBreakInterval must be at least 1.');
    }

    return new TimerSettings(props);
  }

  /** Reconstitute from persisted data without re-running validations. */
  static reconstitute(props: TimerSettingsProps): TimerSettings {
    return new TimerSettings(props);
  }

  get workDuration(): Duration {
    return this._props.workDuration;
  }

  get shortBreakDuration(): Duration {
    return this._props.shortBreakDuration;
  }

  get longBreakDuration(): Duration {
    return this._props.longBreakDuration;
  }

  get longBreakInterval(): number {
    return this._props.longBreakInterval;
  }

  get autoStart(): boolean {
    return this._props.autoStart;
  }

  withWorkDuration(duration: Duration): TimerSettings {
    return new TimerSettings({ ...this._props, workDuration: duration });
  }

  withShortBreakDuration(duration: Duration): TimerSettings {
    return new TimerSettings({ ...this._props, shortBreakDuration: duration });
  }

  withLongBreakDuration(duration: Duration): TimerSettings {
    return new TimerSettings({ ...this._props, longBreakDuration: duration });
  }

  withLongBreakInterval(interval: number): TimerSettings {
    if (interval < 1) {
      throw new DomainError('longBreakInterval must be at least 1.');
    }
    return new TimerSettings({ ...this._props, longBreakInterval: interval });
  }

  withAutoStart(autoStart: boolean): TimerSettings {
    return new TimerSettings({ ...this._props, autoStart });
  }

  toProps(): Readonly<TimerSettingsProps> {
    return Object.freeze({ ...this._props });
  }
}
