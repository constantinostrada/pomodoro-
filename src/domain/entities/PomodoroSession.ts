/**
 * DOMAIN LAYER — Entity
 *
 * PomodoroSession represents a single focus/break interval.
 * It owns and enforces all business invariants about a session's lifecycle.
 *
 * Allowed imports: domain/ only.
 */

import type { SessionId } from '../value-objects/SessionId';
import type { Duration } from '../value-objects/Duration';
import { PhaseType } from '../value-objects/PhaseType';
import { DomainError } from '../errors/DomainError';

export type SessionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'cancelled';

export interface PomodoroSessionProps {
  id: SessionId;
  phase: PhaseType;
  duration: Duration;
  status: SessionStatus;
  /** ISO-8601 timestamp when the session was created */
  createdAt: string;
  /** ISO-8601 timestamp when the session was last started/resumed */
  startedAt: string | null;
  /** ISO-8601 timestamp when the session reached 'completed' */
  completedAt: string | null;
  /** Elapsed milliseconds accumulated across start/pause cycles */
  elapsedMs: number;
}

export class PomodoroSession {
  private readonly _props: PomodoroSessionProps;

  private constructor(props: PomodoroSessionProps) {
    this._props = { ...props };
  }

  // ── Factory ────────────────────────────────────────────────────────────────

  static create(
    id: SessionId,
    phase: PhaseType,
    duration: Duration,
    now: string = new Date().toISOString(),
  ): PomodoroSession {
    return new PomodoroSession({
      id,
      phase,
      duration,
      status: 'idle',
      createdAt: now,
      startedAt: null,
      completedAt: null,
      elapsedMs: 0,
    });
  }

  /** Reconstitute a session from persisted data (no invariant side-effects). */
  static reconstitute(props: PomodoroSessionProps): PomodoroSession {
    return new PomodoroSession(props);
  }

  // ── Accessors ──────────────────────────────────────────────────────────────

  get id(): SessionId {
    return this._props.id;
  }

  get phase(): PhaseType {
    return this._props.phase;
  }

  get duration(): Duration {
    return this._props.duration;
  }

  get status(): SessionStatus {
    return this._props.status;
  }

  get createdAt(): string {
    return this._props.createdAt;
  }

  get startedAt(): string | null {
    return this._props.startedAt;
  }

  get completedAt(): string | null {
    return this._props.completedAt;
  }

  get elapsedMs(): number {
    return this._props.elapsedMs;
  }

  get remainingMs(): number {
    const total = this._props.duration.toMilliseconds();
    return Math.max(0, total - this._props.elapsedMs);
  }

  get isFinished(): boolean {
    return this._props.status === 'completed' || this._props.status === 'cancelled';
  }

  // ── Behaviour / Commands ───────────────────────────────────────────────────

  start(now: string = new Date().toISOString()): PomodoroSession {
    if (this._props.status !== 'idle' && this._props.status !== 'paused') {
      throw new DomainError(
        `Cannot start a session that is "${this._props.status}".`,
      );
    }

    return new PomodoroSession({
      ...this._props,
      status: 'running',
      startedAt: now,
    });
  }

  pause(now: string = new Date().toISOString()): PomodoroSession {
    if (this._props.status !== 'running') {
      throw new DomainError(
        `Cannot pause a session that is "${this._props.status}".`,
      );
    }

    const startedAt = this._props.startedAt!;
    const elapsed = Date.parse(now) - Date.parse(startedAt);

    return new PomodoroSession({
      ...this._props,
      status: 'paused',
      elapsedMs: this._props.elapsedMs + elapsed,
      startedAt: null,
    });
  }

  complete(now: string = new Date().toISOString()): PomodoroSession {
    if (this._props.status !== 'running') {
      throw new DomainError(
        `Cannot complete a session that is "${this._props.status}".`,
      );
    }

    return new PomodoroSession({
      ...this._props,
      status: 'completed',
      completedAt: now,
      elapsedMs: this._props.duration.toMilliseconds(),
    });
  }

  cancel(): PomodoroSession {
    if (this.isFinished) {
      throw new DomainError(
        `Cannot cancel a session that is already "${this._props.status}".`,
      );
    }

    return new PomodoroSession({
      ...this._props,
      status: 'cancelled',
    });
  }

  // ── Serialisation helper (domain → plain object) ───────────────────────────

  toProps(): Readonly<PomodoroSessionProps> {
    return Object.freeze({ ...this._props });
  }
}
