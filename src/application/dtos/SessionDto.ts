/**
 * APPLICATION LAYER — DTOs
 *
 * Plain data transfer objects that cross the application boundary.
 * No domain classes leak beyond this layer.
 *
 * Allowed imports: domain/, application/
 */

import type { PhaseTypeValue } from '@/domain/value-objects/PhaseType';
import type { SessionStatus } from '@/domain/entities/PomodoroSession';

export interface SessionDto {
  id: string;
  phase: PhaseTypeValue;
  /** Total duration in minutes */
  durationMinutes: number;
  status: SessionStatus;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  elapsedMs: number;
  remainingMs: number;
}

export interface TimerSettingsDto {
  workDurationMinutes: number;
  shortBreakDurationMinutes: number;
  longBreakDurationMinutes: number;
  longBreakInterval: number;
  autoStart: boolean;
}
