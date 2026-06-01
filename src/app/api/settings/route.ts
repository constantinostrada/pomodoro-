/**
 * Next.js App Router — API Route
 * GET   /api/settings → get current timer settings
 * PATCH /api/settings → update settings (partial)
 */

import { type NextRequest } from 'next/server';

import { makeGetSettingsUseCase, makeUpdateSettingsUseCase } from '@/interfaces/container';
import { SettingsController } from '@/interfaces/http/settings/SettingsController';

function makeController(): SettingsController {
  return new SettingsController(
    makeGetSettingsUseCase(),
    makeUpdateSettingsUseCase(),
  );
}

export async function GET(): Promise<Response> {
  return makeController().get();
}

export async function PATCH(req: NextRequest): Promise<Response> {
  return makeController().update(req);
}
