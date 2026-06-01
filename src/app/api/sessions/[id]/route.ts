/**
 * Next.js App Router — API Route
 * GET /api/sessions/:id → get a session by ID
 */

import {
  makeGetSessionUseCase,
  makeListSessionsUseCase,
  makeStartSessionUseCase,
  makePauseSessionUseCase,
  makeResumeSessionUseCase,
  makeCompleteSessionUseCase,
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

export async function GET(_req: Request, { params }: RouteParams): Promise<Response> {
  return makeController().get(params.id);
}
