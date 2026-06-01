/**
 * INTERFACES LAYER — Dependency Injection Container
 *
 * Wires together infrastructure implementations with application use cases.
 * This is the ONLY place where concrete infrastructure classes are instantiated.
 *
 * Interfaces layer imports application/ use cases and wires them with
 * infrastructure implementations via the constructor DI pattern.
 *
 * Note: In a production app with a real DB, consider a proper DI library
 * (e.g. tsyringe, inversify) or a Next.js-compatible singleton pattern.
 *
 * Allowed imports: application/ (use cases), infrastructure/ (implementations)
 */

import { InMemoryPomodoroSessionRepository } from '@/infrastructure/persistence/InMemoryPomodoroSessionRepository';
import { LocalStorageTimerSettingsRepository } from '@/infrastructure/persistence/LocalStorageTimerSettingsRepository';

import { StartSessionUseCase } from '@/application/use-cases/StartSessionUseCase';
import { PauseSessionUseCase } from '@/application/use-cases/PauseSessionUseCase';
import { ResumeSessionUseCase } from '@/application/use-cases/ResumeSessionUseCase';
import { CompleteSessionUseCase } from '@/application/use-cases/CompleteSessionUseCase';
import { GetSessionUseCase } from '@/application/use-cases/GetSessionUseCase';
import { ListSessionsUseCase } from '@/application/use-cases/ListSessionsUseCase';
import { GetSettingsUseCase } from '@/application/use-cases/GetSettingsUseCase';
import { UpdateSettingsUseCase } from '@/application/use-cases/UpdateSettingsUseCase';

// ── Singleton repositories ─────────────────────────────────────────────────
// In a multi-user app, scope these per request.
const sessionRepository = new InMemoryPomodoroSessionRepository();
const settingsRepository = new LocalStorageTimerSettingsRepository();

// ── Use case factory functions ─────────────────────────────────────────────
// Called lazily so hot-reload in dev doesn't accumulate stale instances.

export function makeStartSessionUseCase(): StartSessionUseCase {
  return new StartSessionUseCase(sessionRepository, settingsRepository);
}

export function makePauseSessionUseCase(): PauseSessionUseCase {
  return new PauseSessionUseCase(sessionRepository);
}

export function makeResumeSessionUseCase(): ResumeSessionUseCase {
  return new ResumeSessionUseCase(sessionRepository);
}

export function makeCompleteSessionUseCase(): CompleteSessionUseCase {
  return new CompleteSessionUseCase(sessionRepository, settingsRepository);
}

export function makeGetSessionUseCase(): GetSessionUseCase {
  return new GetSessionUseCase(sessionRepository);
}

export function makeListSessionsUseCase(): ListSessionsUseCase {
  return new ListSessionsUseCase(sessionRepository);
}

export function makeGetSettingsUseCase(): GetSettingsUseCase {
  return new GetSettingsUseCase(settingsRepository);
}

export function makeUpdateSettingsUseCase(): UpdateSettingsUseCase {
  return new UpdateSettingsUseCase(settingsRepository);
}
