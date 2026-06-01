/**
 * APPLICATION LAYER — Use Case
 *
 * CompleteSessionUseCase marks a running session as "completed".
 * It also determines what the next suggested phase should be,
 * using the PhaseScheduler domain service.
 *
 * Allowed imports: domain/, application/
 */

import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import type { ITimerSettingsRepository } from '@/domain/repositories/ITimerSettingsRepository';
import { SessionId } from '@/domain/value-objects/SessionId';
import { PhaseScheduler } from '@/domain/services/PhaseScheduler';

import type { SessionDto } from '../dtos/SessionDto';
import type { PhaseTypeValue } from '@/domain/value-objects/PhaseType';
import { NotFoundError } from '../errors/ApplicationError';
import { SessionMapper } from '../mappers/SessionMapper';

export interface CompleteSessionInput {
  sessionId: string;
  /** Number of work sessions completed so far (before this one). */
  completedWorkCount: number;
}

export interface CompleteSessionOutput {
  session: SessionDto;
  nextPhase: PhaseTypeValue;
}

export class CompleteSessionUseCase {
  constructor(
    private readonly sessionRepo: IPomodoroSessionRepository,
    private readonly settingsRepo: ITimerSettingsRepository,
  ) {}

  async execute(dto: CompleteSessionInput): Promise<CompleteSessionOutput> {
    const id = SessionId.from(dto.sessionId);
    const session = await this.sessionRepo.findById(id);

    if (!session) {
      throw new NotFoundError('PomodoroSession', dto.sessionId);
    }

    const completed = session.complete();
    await this.sessionRepo.save(completed);

    const settings = await this.settingsRepo.load();
    const nextPhase = PhaseScheduler.nextPhase(
      dto.completedWorkCount + 1,
      settings.longBreakInterval,
    );

    return {
      session: SessionMapper.toDto(completed),
      nextPhase: nextPhase.value,
    };
  }
}
