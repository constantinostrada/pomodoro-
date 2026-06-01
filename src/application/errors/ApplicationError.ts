/**
 * APPLICATION LAYER — Application Exception
 *
 * Wraps domain errors or signals use-case–level failures
 * (e.g., "session not found") without leaking infrastructure details.
 *
 * Allowed imports: domain/, application/
 */

export class ApplicationError extends Error {
  public readonly code: string;

  constructor(message: string, code = 'APPLICATION_ERROR') {
    super(message);
    this.name = 'ApplicationError';
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends ApplicationError {
  constructor(resource: string, id: string) {
    super(`${resource} with id "${id}" was not found.`, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}
