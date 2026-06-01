/**
 * DOMAIN LAYER — Domain Service
 *
 * PhaseScheduler encapsulates the rule for deciding which phase comes next
 * after a work session completes. This logic does not belong to a single
 * entity, so it lives here as a pure, stateless domain service.
 *
 * Allowed imports: domain/ only.
 */

import { PhaseType } from '../value-objects/PhaseType';

export class PhaseScheduler {
  /**
   * Determines the next phase given how many work sessions have been
   * completed and the configured long-break interval.
   *
   * @param completedWorkSessions  Total work sessions finished so far (≥ 0).
   * @param longBreakInterval      Number of work sessions between long breaks (≥ 1).
   * @returns The next PhaseType value.
   */
  static nextPhase(
    completedWorkSessions: number,
    longBreakInterval: number,
  ): PhaseType {
    if (completedWorkSessions <= 0) {
      return PhaseType.work();
    }

    const isDueLongBreak = completedWorkSessions % longBreakInterval === 0;
    return isDueLongBreak ? PhaseType.longBreak() : PhaseType.shortBreak();
  }
}
