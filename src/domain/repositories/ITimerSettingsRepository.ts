/**
 * DOMAIN LAYER — Repository Interface
 *
 * Contract for loading and persisting the user's timer configuration.
 *
 * Allowed imports: domain/ only.
 */

import type { TimerSettings } from '../entities/TimerSettings';

export interface ITimerSettingsRepository {
  /** Load settings (returns sensible defaults when nothing is saved yet). */
  load(): Promise<TimerSettings>;

  /** Persist the current settings. */
  save(settings: TimerSettings): Promise<void>;
}
