// Every query on the use_cases table. Security is enforced by RLS and the
// protect_use_case_columns trigger; these functions only shape the requests.

import { supabase } from './supabase'
import type { DashboardUseCase, ReviewInput, ReviewUseCase, Status, UseCase, UseCaseInput } from './types'

const COLUMNS =
  'id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, updated_at'

/**
 * The given user's own use cases, newest first. The explicit user_id filter
 * matters for managers: RLS lets them read every row, but this list is theirs only.
 */
export function listMyUseCases(userId: string) {
  return supabase
    .from('use_cases')
    .select(COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .overrideTypes<UseCase[], { merge: false }>()
}

/** One of the user's own use cases, or null if it does not exist or is not theirs. */
export function getMyUseCase(id: string, userId: string) {
  return supabase
    .from('use_cases')
    .select(COLUMNS)
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle<UseCase>()
}

/** Creates a use case. The database sets user_id, status = 'Idea' and manager_comment = null. */
export function createUseCase(input: UseCaseInput) {
  return supabase.from('use_cases').insert(input).select('id').single<{ id: string }>()
}

/** Updates the author-editable fields only (never status or manager_comment). */
export function updateMyUseCase(id: string, userId: string, input: UseCaseInput) {
  return supabase
    .from('use_cases')
    .update(input)
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle<{ id: string }>()
}

export function deleteMyUseCase(id: string, userId: string) {
  return supabase
    .from('use_cases')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle<{ id: string }>()
}

// --- Manager review ---------------------------------------------------------

// Embeds the author's name (user_id → profiles) and the department name.
// Managers can read every profile (RLS), so every author name comes back.
const REVIEW_COLUMNS = `${COLUMNS}, author:profiles(full_name), department:departments(name)`

export interface ReviewFilters {
  status?: Status
  departmentId?: string
}

/** All use cases a manager can see, newest first, optionally filtered. */
export function listAllUseCases({ status, departmentId }: ReviewFilters) {
  let query = supabase.from('use_cases').select(REVIEW_COLUMNS)
  if (status) query = query.eq('status', status)
  if (departmentId) query = query.eq('department_id', departmentId)
  return query.order('created_at', { ascending: false }).overrideTypes<ReviewUseCase[], { merge: false }>()
}

/**
 * Sets status and manager_comment. Only managers may do this: the
 * protect_use_case_columns trigger rejects anyone else with 42501.
 */
export function reviewUseCase(id: string, input: ReviewInput) {
  return supabase
    .from('use_cases')
    .update(input)
    .eq('id', id)
    .select(REVIEW_COLUMNS)
    .maybeSingle<ReviewUseCase>()
}

// --- Manager dashboard ------------------------------------------------------

/**
 * Every use case the caller can see, with only the columns the dashboard needs.
 * For a manager that is all use cases (RLS). The dashboard filters and sums in
 * the browser, in src/lib/dashboardStats.ts.
 */
export function listUseCasesForDashboard() {
  return supabase
    .from('use_cases')
    .select('id, status, ai_tool, department_id, hours_saved_per_week')
    .overrideTypes<DashboardUseCase[], { merge: false }>()
}
