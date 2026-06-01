/**
 * Next.js App Router — API Route
 * POST /api/sessions/:id/resume → resume a paused session
 */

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

export async function POST(_req: Request, { params }: RouteParams): Promise<Response> {
  return makeController().resume(params.id);
}
