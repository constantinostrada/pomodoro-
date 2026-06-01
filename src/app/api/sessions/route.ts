/**
 * Next.js App Router — API Route
 * GET  /api/sessions  → list all sessions
 * POST /api/sessions  → start a new session
 *
 * Route handlers are the thinnest possible glue between HTTP and controllers.
 */

import { type NextRequest } from 'next/server';

import {
  makeStartSessionUseCase,
  makePauseSessionUseCase,
  makeResumeSessionUseCase,
  makeCompleteSessionUseCase,
  makeGetSessionUseCase,
  makeListSessionsUseCase,
} from '@/interfaces/container';
import { SessionController } from '@/interfaces/http/sessions/SessionController';

function makeController(): SessionController {
  return new SessionController(
    makeStartSessionUseCase(),
    makePauseSessionUseCase(),
    makeResumeSessionUseCase(),
    makeCompleteSessionUseCase(),
    makeGetSessionUseCase(),
    makeListSessionsUseCase(),
  );
}

export async function GET(): Promise<Response> {
  return makeController().list();
}

export async function POST(req: NextRequest): Promise<Response> {
  return makeController().start(req);
}
