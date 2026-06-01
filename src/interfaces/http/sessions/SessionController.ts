/**
 * INTERFACES LAYER — Controller
 *
 * SessionController is the single point of entry for all session-related
 * HTTP operations. It delegates immediately to use cases — no business
 * logic lives here.
 *
 * Pattern: validate input → call use case → serialize output.
 *
 * Allowed imports: application/ (use cases, DTOs)
 */

import { v4 as uuidv4 } from 'uuid';
import { NextRequest } from 'next/server';

import type { StartSessionUseCase } from '@/application/use-cases/StartSessionUseCase';
import type { PauseSessionUseCase } from '@/application/use-cases/PauseSessionUseCase';
import type { ResumeSessionUseCase } from '@/application/use-cases/ResumeSessionUseCase';
import type { CompleteSessionUseCase } from '@/application/use-cases/CompleteSessionUseCase';
import type { GetSessionUseCase } from '@/application/use-cases/GetSessionUseCase';
import type { ListSessionsUseCase } from '@/application/use-cases/ListSessionsUseCase';

import { ok, created, handleError } from '../helpers';

interface StartBody {
  phaseType?: string;
}

interface CompleteBody {
  completedWorkCount?: number;
}

export class SessionController {
  constructor(
    private readonly startSession: StartSessionUseCase,
    private readonly pauseSession: PauseSessionUseCase,
    private readonly resumeSession: ResumeSessionUseCase,
    private readonly completeSession: CompleteSessionUseCase,
    private readonly getSession: GetSessionUseCase,
    private readonly listSessions: ListSessionsUseCase,
  ) {}

  async list(): ReturnType<typeof ok> {
    try {
      const sessions = await this.listSessions.execute();
      return ok(sessions as never);
    } catch (e) {
      return handleError(e);
    }
  }

  async start(req: NextRequest): ReturnType<typeof created> {
    try {
      const body = (await req.json().catch(() => ({}))) as StartBody;
      const session = await this.startSession.execute({
        sessionId: uuidv4(),
        phaseType: body.phaseType,
      });
      return created(session as never);
    } catch (e) {
      return handleError(e);
    }
  }

  async get(sessionId: string): ReturnType<typeof ok> {
    try {
      const session = await this.getSession.execute({ sessionId });
      return ok(session as never);
    } catch (e) {
      return handleError(e);
    }
  }

  async pause(sessionId: string): ReturnType<typeof ok> {
    try {
      const session = await this.pauseSession.execute({ sessionId });
      return ok(session as never);
    } catch (e) {
      return handleError(e);
    }
  }

  async resume(sessionId: string): ReturnType<typeof ok> {
    try {
      const session = await this.resumeSession.execute({ sessionId });
      return ok(session as never);
    } catch (e) {
      return handleError(e);
    }
  }

  async complete(sessionId: string, req: NextRequest): ReturnType<typeof ok> {
    try {
      const body = (await req.json().catch(() => ({}))) as CompleteBody;
      const result = await this.completeSession.execute({
        sessionId,
        completedWorkCount: body.completedWorkCount ?? 0,
      });
      return ok(result as never);
    } catch (e) {
      return handleError(e);
    }
  }
}
