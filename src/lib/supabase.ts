import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const missing = [
  !supabaseUrl && 'VITE_SUPABASE_URL',
  !supabaseAnonKey && 'VITE_SUPABASE_ANON_KEY',
].filter(Boolean)

if (missing.length > 0) {
  // Fail loudly: a blank page with no reason is much harder to debug.
  throw new Error(
    `Missing environment variable(s): ${missing.join(', ')}. ` +
      'Locally, copy .env.example to .env and fill them in. ' +
      'On Netlify, set them in Site settings → Environment variables and redeploy.',
  )
}

// The only Supabase client in the app. Uses the anon (publishable) key only:
// all security is enforced by RLS and triggers in Postgres.
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
