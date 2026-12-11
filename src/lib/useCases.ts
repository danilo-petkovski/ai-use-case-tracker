// Every query on the use_cases table. Security is enforced by RLS and the
// protect_use_case_columns trigger; these functions only shape the requests.

import { supabase } from './supabase'
import type { UseCase, UseCaseInput } from './types'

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
    .returns<UseCase[]>()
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
