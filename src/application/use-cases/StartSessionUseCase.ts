/**
 * APPLICATION LAYER — Use Case
 *
 * StartSessionUseCase creates a brand-new PomodoroSession and immediately
 * transitions it to the "running" state, persisting it via the repository.
 *
 * Follows the single-responsibility principle: one class, one action.
 * Receives ALL dependencies via constructor (dependency injection).
 *
 * Allowed imports: domain/, application/
 */

import { SessionId } from '@/domain/value-objects/SessionId';
import { Duration } from '@/domain/value-objects/Duration';
import { PhaseType } from '@/domain/value-objects/PhaseType';
import { PomodoroSession } from '@/domain/entities/PomodoroSession';
import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import type { ITimerSettingsRepository } from '@/domain/repositories/ITimerSettingsRepository';

import type { SessionDto } from '../dtos/SessionDto';
import { SessionMapper } from '../mappers/SessionMapper';

export interface StartSessionInput {
  /** Pre-generated UUID supplied by the caller (infrastructure or interface layer). */
  sessionId: string;
  /** Optional override; defaults to settings.workDuration */
  phaseType?: string;
}

export class StartSessionUseCase {
  constructor(
    private readonly sessionRepo: IPomodoroSessionRepository,
    private readonly settingsRepo: ITimerSettingsRepository,
  ) {}

  async execute(dto: StartSessionInput): Promise<SessionDto> {
    const settings = await this.settingsRepo.load();
    const phase = dto.phaseType
      ? PhaseType.from(dto.phaseType)
      : PhaseType.work();

    const duration =
      phase.isWork()
        ? settings.workDuration
        : phase.value === 'short_break'
          ? settings.shortBreakDuration
          : settings.longBreakDuration;

    const id = SessionId.from(dto.sessionId);
    const session = PomodoroSession.create(id, phase, duration);
    const running = session.start();

    await this.sessionRepo.save(running);

    return SessionMapper.toDto(running);
  }
}
