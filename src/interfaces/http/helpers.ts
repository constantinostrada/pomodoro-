/**
 * INTERFACES LAYER — HTTP helpers
 *
 * Thin utilities for building Next.js Route Handler responses consistently.
 * Maps application/domain errors to appropriate HTTP status codes.
 *
 * Allowed imports: application/ (errors, DTOs)
 */

import { NextResponse } from 'next/server';

import { ApplicationError, NotFoundError } from '@/application/errors/ApplicationError';
import { DomainError } from '@/domain/errors/DomainError';

type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

export function ok<T extends JsonValue>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function created<T extends JsonValue>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 });
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function handleError(error: unknown): NextResponse {
  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 404 });
  }

  if (error instanceof ApplicationError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: 422 });
  }

  if (error instanceof DomainError) {
    return NextResponse.json({ error: error.message, code: 'DOMAIN_ERROR' }, { status: 400 });
  }

  // Unknown / unexpected error — log it here in a real app (not in domain!)
  console.error('[Unhandled error]', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
