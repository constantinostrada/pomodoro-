/**
 * APPLICATION LAYER — Mapper
 *
 * Converts between domain entities and DTOs.
 * Infrastructure or interfaces must never perform this mapping directly.
 *
 * Allowed imports: domain/, application/
 */

import type { PomodoroSession } from '@/domain/entities/PomodoroSession';
import type { TimerSettings } from '@/domain/entities/TimerSettings';

import type { SessionDto, TimerSettingsDto } from '../dtos/SessionDto';

export class SessionMapper {
  static toDto(session: PomodoroSession): SessionDto {
    const props = session.toProps();
    return {
      id: props.id.value,
      phase: props.phase.value,
      durationMinutes: props.duration.minutes,
      status: props.status,
      createdAt: props.createdAt,
      startedAt: props.startedAt,
      completedAt: props.completedAt,
      elapsedMs: props.elapsedMs,
      remainingMs: session.remainingMs,
    };
  }

  static settingsToDto(settings: TimerSettings): TimerSettingsDto {
    return {
      workDurationMinutes: settings.workDuration.minutes,
      shortBreakDurationMinutes: settings.shortBreakDuration.minutes,
      longBreakDurationMinutes: settings.longBreakDuration.minutes,
      longBreakInterval: settings.longBreakInterval,
      autoStart: settings.autoStart,
    };
  }
}
