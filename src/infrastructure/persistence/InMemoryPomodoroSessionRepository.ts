/**
 * INFRASTRUCTURE LAYER — Repository Implementation
 *
 * InMemoryPomodoroSessionRepository fulfils the IPomodoroSessionRepository contract
 * using a plain in-memory Map. This is ideal for development, testing, and
 * a browser-only Pomodoro timer that doesn't need a backend.
 *
 * It maps raw plain objects → domain entities on reads, and
 * domain entities → plain objects on writes (no ORM / DB leaks into domain).
 *
 * Allowed imports: domain/, application/, infrastructure/
 */

import { PomodoroSession } from '@/domain/entities/PomodoroSession';
import type { PomodoroSessionProps } from '@/domain/entities/PomodoroSession';
import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import { SessionId } from '@/domain/value-objects/SessionId';
import { Duration } from '@/domain/value-objects/Duration';
import { PhaseType } from '@/domain/value-objects/PhaseType';

/** Raw storage record — uses primitives only so it can be JSON-serialised. */
interface SessionRecord {
  id: string;
  phase: string;
  durationMinutes: number;
  status: PomodoroSessionProps['status'];
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  elapsedMs: number;
}

function toRecord(session: PomodoroSession): SessionRecord {
  const p = session.toProps();
  return {
    id: p.id.value,
    phase: p.phase.value,
    durationMinutes: p.duration.minutes,
    status: p.status,
    createdAt: p.createdAt,
    startedAt: p.startedAt,
    completedAt: p.completedAt,
    elapsedMs: p.elapsedMs,
  };
}

function toDomain(record: SessionRecord): PomodoroSession {
  return PomodoroSession.reconstitute({
    id: SessionId.from(record.id),
    phase: PhaseType.from(record.phase),
    duration: Duration.fromMinutes(record.durationMinutes),
    status: record.status,
    createdAt: record.createdAt,
    startedAt: record.startedAt,
    completedAt: record.completedAt,
    elapsedMs: record.elapsedMs,
  });
}

export class InMemoryPomodoroSessionRepository implements IPomodoroSessionRepository {
  private readonly store = new Map<string, SessionRecord>();

  async save(session: PomodoroSession): Promise<void> {
    this.store.set(session.id.value, toRecord(session));
  }

  async findById(id: SessionId): Promise<PomodoroSession | null> {
    const record = this.store.get(id.value);
    return record ? toDomain(record) : null;
  }

  async findAll(): Promise<PomodoroSession[]> {
    return [...this.store.values()]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(toDomain);
  }

  async delete(id: SessionId): Promise<void> {
    this.store.delete(id.value);
  }
}
