/**
 * Next.js App Router — API Route
 * POST /api/sessions/:id/complete → mark a session as completed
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

interface RouteParams {
  params: { id: string };
}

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

export async function POST(req: NextRequest, { params }: RouteParams): Promise<Response> {
  return makeController().complete(params.id, req);
}
