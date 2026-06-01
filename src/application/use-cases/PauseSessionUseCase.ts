/**
 * APPLICATION LAYER — Use Case
 *
 * PauseSessionUseCase transitions a running session to "paused",
 * accumulating elapsed time.
 *
 * Allowed imports: domain/, application/
 */

import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import { SessionId } from '@/domain/value-objects/SessionId';

import type { SessionDto } from '../dtos/SessionDto';
import { NotFoundError } from '../errors/ApplicationError';
import { SessionMapper } from '../mappers/SessionMapper';

export interface PauseSessionInput {
  sessionId: string;
}

export class PauseSessionUseCase {
  constructor(private readonly sessionRepo: IPomodoroSessionRepository) {}

  async execute(dto: PauseSessionInput): Promise<SessionDto> {
    const id = SessionId.from(dto.sessionId);
    const session = await this.sessionRepo.findById(id);

    if (!session) {
      throw new NotFoundError('PomodoroSession', dto.sessionId);
    }

    const paused = session.pause();
    await this.sessionRepo.save(paused);

    return SessionMapper.toDto(paused);
  }
}
