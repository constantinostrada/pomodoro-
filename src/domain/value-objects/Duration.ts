/**
 * DOMAIN LAYER — Value Object
 *
 * Duration is an immutable, validated representation of a time interval in minutes.
 * It encapsulates conversion logic and guards against nonsensical values.
 *
 * Allowed imports: domain/ only.
 */

import { DomainError } from '../errors/DomainError';

/** Minimum: 1 min — Maximum: 120 min (2 hours) */
const MIN_MINUTES = 1;
const MAX_MINUTES = 120;

export class Duration {
  private readonly _minutes: number;

  private constructor(minutes: number) {
    this._minutes = minutes;
  }

  static fromMinutes(minutes: number): Duration {
    if (!Number.isInteger(minutes)) {
      throw new DomainError(`Duration must be a whole number of minutes; got ${minutes}.`);
    }
    if (minutes < MIN_MINUTES || minutes > MAX_MINUTES) {
      throw new DomainError(
        `Duration must be between ${MIN_MINUTES} and ${MAX_MINUTES} minutes; got ${minutes}.`,
      );
    }
    return new Duration(minutes);
  }

  get minutes(): number {
    return this._minutes;
  }

  toMilliseconds(): number {
    return this._minutes * 60 * 1_000;
  }

  toSeconds(): number {
    return this._minutes * 60;
  }

  equals(other: Duration): boolean {
    return this._minutes === other._minutes;
  }

  toString(): string {
    return `${this._minutes}m`;
  }
}
