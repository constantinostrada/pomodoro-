/**
 * APPLICATION LAYER — Use Case
 *
 * GetSessionUseCase retrieves a single session by ID.
 *
 * Allowed imports: domain/, application/
 */

import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import { SessionId } from '@/domain/value-objects/SessionId';

import type { SessionDto } from '../dtos/SessionDto';
import { NotFoundError } from '../errors/ApplicationError';
import { SessionMapper } from '../mappers/SessionMapper';

export interface GetSessionInput {
  sessionId: string;
}

export class GetSessionUseCase {
  constructor(private readonly sessionRepo: IPomodoroSessionRepository) {}

  async execute(dto: GetSessionInput): Promise<SessionDto> {
    const id = SessionId.from(dto.sessionId);
    const session = await this.sessionRepo.findById(id);

    if (!session) {
      throw new NotFoundError('PomodoroSession', dto.sessionId);
    }

    return SessionMapper.toDto(session);
  }
}
