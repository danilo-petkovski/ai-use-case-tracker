// Row types for the tables in supabase/migrations/. Keep in sync with the schema.

import type { AI_TOOLS, STATUSES } from './constants'

export type Role = 'employee' | 'manager'
export type AiTool = (typeof AI_TOOLS)[number]
export type Status = (typeof STATUSES)[number]

export interface Department {
  id: string
  name: string
}

export interface Profile {
  id: string
  full_name: string
  department_id: string | null
  role: Role
}

export interface UseCase {
  id: string
  user_id: string
  title: string
  problem: string
  ai_tool: AiTool
  department_id: string
  hours_saved_per_week: number
  status: Status
  manager_comment: string | null
  created_at: string
  updated_at: string
}

/** The columns an author can set. status and manager_comment are manager-only. */
export type UseCaseInput = Pick<UseCase, 'title' | 'problem' | 'ai_tool' | 'department_id' | 'hours_saved_per_week'>
