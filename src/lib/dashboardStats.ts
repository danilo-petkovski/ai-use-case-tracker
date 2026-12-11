// Dashboard numbers: plain functions over DashboardData (loaded once by
// DashboardPage). No queries here. Add new numbers with the
// new-dashboard-card skill (.claude/skills/new-dashboard-card/SKILL.md).

import type { DashboardData, DashboardUseCase } from './types'

/**
 * Only use cases with status 'In use'. Every "hours saved" number must be
 * computed from this: ideas, tests and rejected use cases save no time yet.
 */
export function inUse(useCases: DashboardUseCase[]): DashboardUseCase[] {
  return useCases.filter((useCase) => useCase.status === 'In use')
}

/** Sum of hours_saved_per_week. Number() guards against numeric values arriving as strings. */
export function sumHours(useCases: DashboardUseCase[]): number {
  return useCases.reduce((total, useCase) => total + Number(useCase.hours_saved_per_week), 0)
}

// --- Cards ------------------------------------------------------------------

/** Total hours saved per week, counting only use cases with status 'In use'. */
export function totalHoursSaved(data: DashboardData): number {
  return sumHours(inUse(data.useCases))
}
