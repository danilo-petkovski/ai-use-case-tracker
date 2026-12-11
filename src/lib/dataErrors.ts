import type { PostgrestError } from '@supabase/supabase-js'

/** Turns an error from a database query into a message a user can act on. */
export function dataErrorMessage(error: PostgrestError | Error | unknown): string {
  if (error instanceof TypeError) {
    return "Can't reach the server. Check your connection and try again."
  }

  const pgError = error as Partial<PostgrestError> | null
  switch (pgError?.code) {
    case '42501': // RLS or the protect_use_case_columns trigger said no
      return 'You are not allowed to do that.'
    case '23514': // CHECK constraint
      return 'Some values are not allowed. Check the form and try again.'
    case '23502': // NOT NULL
      return 'A required field is missing.'
    case '23503': // foreign key, e.g. an unknown department
      return 'The selected department does not exist anymore. Refresh the page and try again.'
    case 'PGRST301':
    case 'PGRST303':
      return 'Your session has expired. Log in again.'
  }

  const message = pgError?.message
  if (message?.includes('Failed to fetch')) {
    return "Can't reach the server. Check your connection and try again."
  }
  return message ? `Something went wrong: ${message}` : 'Something went wrong. Please try again.'
}
