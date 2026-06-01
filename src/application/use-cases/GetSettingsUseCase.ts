/**
 * APPLICATION LAYER — Use Case
 *
 * GetSettingsUseCase loads and returns the current timer configuration.
 *
 * Allowed imports: domain/, application/
 */

import type { ITimerSettingsRepository } from '@/domain/repositories/ITimerSettingsRepository';

import type { TimerSettingsDto } from '../dtos/SessionDto';
import { SessionMapper } from '../mappers/SessionMapper';

export class GetSettingsUseCase {
  constructor(private readonly settingsRepo: ITimerSettingsRepository) {}

  async execute(): Promise<TimerSettingsDto> {
    const settings = await this.settingsRepo.load();
    return SessionMapper.settingsToDto(settings);
  }
}
