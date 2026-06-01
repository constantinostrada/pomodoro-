/**
 * DOMAIN LAYER — Value Object
 *
 * SessionId is an immutable, type-safe wrapper around a UUID string.
 * Equality is determined purely by value.
 *
 * Allowed imports: domain/ only.
 */

import { DomainError } from '../errors/DomainError';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SessionId {
  private readonly _value: string;

  private constructor(value: string) {
    this._value = value;
  }

  /**
   * Creates a SessionId from an existing UUID string.
   * Throws DomainError for malformed values.
   */
  static from(value: string): SessionId {
    if (!UUID_REGEX.test(value)) {
      throw new DomainError(`"${value}" is not a valid SessionId (UUID required).`);
    }
    return new SessionId(value);
  }

  get value(): string {
    return this._value;
  }

  equals(other: SessionId): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
