/**
 * APPLICATION LAYER — Use Case
 *
 * ListSessionsUseCase returns all sessions, newest first.
 *
 * Allowed imports: domain/, application/
 */

import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';

import type { SessionDto } from '../dtos/SessionDto';
import { SessionMapper } from '../mappers/SessionMapper';

export class ListSessionsUseCase {
  constructor(private readonly sessionRepo: IPomodoroSessionRepository) {}

  async execute(): Promise<SessionDto[]> {
    const sessions = await this.sessionRepo.findAll();
    return sessions.map(SessionMapper.toDto);
  }
}
