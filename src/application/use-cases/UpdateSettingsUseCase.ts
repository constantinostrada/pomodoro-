/**
 * APPLICATION LAYER — Use Case
 *
 * UpdateSettingsUseCase applies partial user changes to TimerSettings and persists them.
 *
 * Allowed imports: domain/, application/
 */

import { Duration } from '@/domain/value-objects/Duration';
import type { ITimerSettingsRepository } from '@/domain/repositories/ITimerSettingsRepository';

import type { TimerSettingsDto } from '../dtos/SessionDto';
import { SessionMapper } from '../mappers/SessionMapper';

export type UpdateSettingsInput = Partial<Omit<TimerSettingsDto, never>>;

export class UpdateSettingsUseCase {
  constructor(private readonly settingsRepo: ITimerSettingsRepository) {}

  async execute(dto: UpdateSettingsInput): Promise<TimerSettingsDto> {
    let settings = await this.settingsRepo.load();

    if (dto.workDurationMinutes !== undefined) {
      settings = settings.withWorkDuration(Duration.fromMinutes(dto.workDurationMinutes));
    }
    if (dto.shortBreakDurationMinutes !== undefined) {
      settings = settings.withShortBreakDuration(
        Duration.fromMinutes(dto.shortBreakDurationMinutes),
      );
    }
    if (dto.longBreakDurationMinutes !== undefined) {
      settings = settings.withLongBreakDuration(
        Duration.fromMinutes(dto.longBreakDurationMinutes),
      );
    }
    if (dto.longBreakInterval !== undefined) {
      settings = settings.withLongBreakInterval(dto.longBreakInterval);
    }
    if (dto.autoStart !== undefined) {
      settings = settings.withAutoStart(dto.autoStart);
    }

    await this.settingsRepo.save(settings);
    return SessionMapper.settingsToDto(settings);
  }
}
