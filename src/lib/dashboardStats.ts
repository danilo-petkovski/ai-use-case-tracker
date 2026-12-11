// Dashboard numbers: plain functions over DashboardData (loaded once by
// DashboardPage). No queries here. Add new numbers with the
// new-dashboard-card skill (.claude/skills/new-dashboard-card/SKILL.md).

import { AI_TOOLS, STATUSES } from './constants'
import type { AiTool, DashboardData, DashboardUseCase, Status } from './types'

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

/** Number of use cases per status, all statuses, in workflow order (STATUSES), zeros included. */
export function useCasesPerStatus(data: DashboardData): { status: Status; count: number }[] {
  return STATUSES.map((status) => ({
    status,
    count: data.useCases.filter((useCase) => useCase.status === status).length,
  }))
}

/** Hours saved per week by department ('In use' only), every department included, highest first. */
export function hoursByDepartment(data: DashboardData): { name: string; hours: number }[] {
  const active = inUse(data.useCases)
  return data.departments
    .map((department) => ({
      name: department.name,
      hours: sumHours(active.filter((useCase) => useCase.department_id === department.id)),
    }))
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name))
}

/** Most used AI tools: use cases per tool over all statuses, every tool included, highest first. */
export function useCasesPerAiTool(data: DashboardData): { tool: AiTool; count: number }[] {
  return AI_TOOLS.map((tool) => ({
    tool,
    count: data.useCases.filter((useCase) => useCase.ai_tool === tool).length,
  })).sort((a, b) => b.count - a.count || a.tool.localeCompare(b.tool))
}
