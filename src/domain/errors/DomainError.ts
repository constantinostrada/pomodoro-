/**
 * DOMAIN LAYER — Custom Exception
 *
 * Base class for all domain-rule violations.
 * Upper layers catch this type to decide on HTTP status / UI messaging.
 *
 * Allowed imports: domain/ only.
 */

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
    // Restore prototype chain in transpiled environments
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
