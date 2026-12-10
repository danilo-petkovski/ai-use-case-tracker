import { isAuthError, isAuthRetryableFetchError } from '@supabase/supabase-js'

const RATE_LIMIT_CODES = new Set([
  'over_request_rate_limit',
  'over_email_send_rate_limit',
  'over_sms_send_rate_limit',
])

/** Turns an error from Supabase Auth into a message a user can act on. */
export function authErrorMessage(error: unknown): string {
  if (isAuthRetryableFetchError(error) || error instanceof TypeError) {
    return "Can't reach the server. Check your connection and try again."
  }

  if (!isAuthError(error)) {
    return 'Something went wrong. Please try again.'
  }

  if (RATE_LIMIT_CODES.has(error.code ?? '')) {
    return 'Too many attempts. Wait a minute and try again.'
  }

  switch (error.code) {
    case 'invalid_credentials':
      return 'Wrong email or password.'
    case 'user_already_exists':
    case 'email_exists':
      return 'An account with this email already exists. Log in instead.'
    case 'weak_password':
      return `Password is too weak. ${error.message}`
    case 'email_address_invalid':
      return 'Please enter a valid email address.'
    case 'email_not_confirmed':
      return 'Your email address is not confirmed yet.'
    case 'signup_disabled':
      return 'Sign-up is currently disabled.'
  }

  // Raised when the on_auth_user_created trigger rejects the profile
  // (for example a blank full name).
  if (error.message.includes('Database error saving new user')) {
    return 'Sign-up failed: your profile could not be created. Check your full name and department.'
  }

  return `Something went wrong: ${error.message}`
}
