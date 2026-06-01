/**
 * DOMAIN LAYER — Value Object (Enum-style)
 *
 * PhaseType represents which kind of Pomodoro interval is running.
 *
 * Allowed imports: domain/ only.
 */

import { DomainError } from '../errors/DomainError';

export type PhaseTypeValue = 'work' | 'short_break' | 'long_break';

const VALID_PHASES: ReadonlySet<PhaseTypeValue> = new Set([
  'work',
  'short_break',
  'long_break',
]);

export class PhaseType {
  private readonly _value: PhaseTypeValue;

  private constructor(value: PhaseTypeValue) {
    this._value = value;
  }

  static from(value: string): PhaseType {
    if (!VALID_PHASES.has(value as PhaseTypeValue)) {
      throw new DomainError(
        `"${value}" is not a valid PhaseType. Must be one of: ${[...VALID_PHASES].join(', ')}.`,
      );
    }
    return new PhaseType(value as PhaseTypeValue);
  }

  static work(): PhaseType {
    return new PhaseType('work');
  }

  static shortBreak(): PhaseType {
    return new PhaseType('short_break');
  }

  static longBreak(): PhaseType {
    return new PhaseType('long_break');
  }

  get value(): PhaseTypeValue {
    return this._value;
  }

  isWork(): boolean {
    return this._value === 'work';
  }

  isBreak(): boolean {
    return this._value === 'short_break' || this._value === 'long_break';
  }

  equals(other: PhaseType): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
