/**
 * INTERFACES LAYER — Controller
 *
 * SettingsController handles HTTP operations for timer configuration.
 * Thin: validate → delegate → respond.
 *
 * Allowed imports: application/ (use cases, DTOs)
 */

import { NextRequest } from 'next/server';

import type { GetSettingsUseCase } from '@/application/use-cases/GetSettingsUseCase';
import type { UpdateSettingsUseCase } from '@/application/use-cases/UpdateSettingsUseCase';
import type { TimerSettingsDto } from '@/application/dtos/SessionDto';

import { ok, handleError } from '../helpers';

export class SettingsController {
  constructor(
    private readonly getSettings: GetSettingsUseCase,
    private readonly updateSettings: UpdateSettingsUseCase,
  ) {}

  async get(): ReturnType<typeof ok> {
    try {
      const settings = await this.getSettings.execute();
      return ok(settings as never);
    } catch (e) {
      return handleError(e);
    }
  }

  async update(req: NextRequest): ReturnType<typeof ok> {
    try {
      const body = (await req.json().catch(() => ({}))) as Partial<TimerSettingsDto>;
      const settings = await this.updateSettings.execute(body);
      return ok(settings as never);
    } catch (e) {
      return handleError(e);
    }
  }
}
