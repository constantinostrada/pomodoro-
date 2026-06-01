/**
 * APPLICATION LAYER — Use Case
 *
 * ResumeSessionUseCase transitions a paused session back to "running".
 *
 * Allowed imports: domain/, application/
 */

import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import { SessionId } from '@/domain/value-objects/SessionId';

import type { SessionDto } from '../dtos/SessionDto';
import { NotFoundError } from '../errors/ApplicationError';
import { SessionMapper } from '../mappers/SessionMapper';

export interface ResumeSessionInput {
  sessionId: string;
}

export class ResumeSessionUseCase {
  constructor(private readonly sessionRepo: IPomodoroSessionRepository) {}

  async execute(dto: ResumeSessionInput): Promise<SessionDto> {
    const id = SessionId.from(dto.sessionId);
    const session = await this.sessionRepo.findById(id);

    if (!session) {
      throw new NotFoundError('PomodoroSession', dto.sessionId);
    }

    const resumed = session.start();
    await this.sessionRepo.save(resumed);

    return SessionMapper.toDto(resumed);
  }
}
