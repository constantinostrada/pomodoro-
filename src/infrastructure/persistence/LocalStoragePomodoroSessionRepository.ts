/**
 * INFRASTRUCTURE LAYER — Repository Implementation
 *
 * LocalStoragePomodoroSessionRepository stores sessions in the browser's
 * localStorage as a JSON array of plain session records.
 * This gives basic persistence across page reloads without a backend.
 *
 * Allowed imports: domain/, application/, infrastructure/
 */

import { PomodoroSession } from '@/domain/entities/PomodoroSession';
import type { PomodoroSessionProps } from '@/domain/entities/PomodoroSession';
import type { IPomodoroSessionRepository } from '@/domain/repositories/IPomodoroSessionRepository';
import { SessionId } from '@/domain/value-objects/SessionId';
import { Duration } from '@/domain/value-objects/Duration';
import { PhaseType } from '@/domain/value-objects/PhaseType';

const STORAGE_KEY = 'pomodoro:sessions';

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

function toDomain(r: SessionRecord): PomodoroSession {
  return PomodoroSession.reconstitute({
    id: SessionId.from(r.id),
    phase: PhaseType.from(r.phase),
    duration: Duration.fromMinutes(r.durationMinutes),
    status: r.status,
    createdAt: r.createdAt,
    startedAt: r.startedAt,
    completedAt: r.completedAt,
    elapsedMs: r.elapsedMs,
  });
}

function readAll(): SessionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAll(records: SessionRecord[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export class LocalStoragePomodoroSessionRepository implements IPomodoroSessionRepository {
  async save(session: PomodoroSession): Promise<void> {
    const records = readAll();
    const idx = records.findIndex((r) => r.id === session.id.value);
    const record = toRecord(session);

    if (idx === -1) {
      records.push(record);
    } else {
      records[idx] = record;
    }

    writeAll(records);
  }

  async findById(id: SessionId): Promise<PomodoroSession | null> {
    const record = readAll().find((r) => r.id === id.value);
    return record ? toDomain(record) : null;
  }

  async findAll(): Promise<PomodoroSession[]> {
    return readAll()
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(toDomain);
  }

  async delete(id: SessionId): Promise<void> {
    const updated = readAll().filter((r) => r.id !== id.value);
    writeAll(updated);
  }
}
