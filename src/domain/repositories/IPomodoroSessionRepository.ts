/**
 * DOMAIN LAYER — Repository Interface
 *
 * Describes what persistence operations the domain needs.
 * There is NO implementation here — only the contract.
 * Infrastructure implements this interface; the domain never knows how.
 *
 * Allowed imports: domain/ only.
 */

import type { PomodoroSession } from '../entities/PomodoroSession';
import type { SessionId } from '../value-objects/SessionId';

export interface IPomodoroSessionRepository {
  /** Persist a new or updated session. */
  save(session: PomodoroSession): Promise<void>;

  /** Retrieve a session by its identity. Returns null when not found. */
  findById(id: SessionId): Promise<PomodoroSession | null>;

  /** Retrieve all sessions, newest first. */
  findAll(): Promise<PomodoroSession[]>;

  /** Remove a session permanently. */
  delete(id: SessionId): Promise<void>;
}
