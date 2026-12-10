import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import type { Location } from 'react-router'
import { AuthShell } from '../components/AuthShell'
import { ErrorMessage, Field, FullPageMessage, inputClass, primaryButtonClass } from '../components/ui'
import { useAuth } from '../lib/AuthContext'
import { authErrorMessage } from '../lib/authErrors'
import { DEMO_MANAGER } from '../lib/demoAccount'
import { supabase } from '../lib/supabase'

/** Where to go after login: the page the user wanted, or the home page. */
function redirectTarget(location: Location): string {
  const from = (location.state as { from?: Location } | null)?.from
  if (!from || from.pathname === '/login' || from.pathname === '/signup') return '/'
  return `${from.pathname}${from.search}${from.hash}`
}

export function LoginPage() {
  const { session, loading } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Already logged in (or just logged in): leave the login page.
  if (session && !loading) {
    return <Navigate to={redirectTarget(location)} replace />
  }
  if (loading && !submitting) {
    return <FullPageMessage>Loading…</FullPageMessage>
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    setSubmitting(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) setError(authErrorMessage(signInError))
      // On success the auth state changes and the <Navigate> above takes over.
    } catch (caught) {
      setError(authErrorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemoAccount() {
    setEmail(DEMO_MANAGER.email)
    setPassword(DEMO_MANAGER.password)
    setError(null)
  }

  return (
    <AuthShell title="Log in">
      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <ErrorMessage message={error} />

        <Field id="email" label="Email">
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
            className={inputClass}
          />
        </Field>

        <Field id="password" label="Password">
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
            className={inputClass}
          />
        </Field>

        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>

        <p className="text-center text-sm text-gray-600">
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline">
            Sign up
          </Link>
        </p>
      </form>

      <section aria-labelledby="demo-heading" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
        <h2 id="demo-heading" className="font-semibold text-amber-900">
          Demo manager account
        </h2>
        <p className="mt-1 text-amber-800">Log in with this account to test the manager role.</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-amber-800">Email</dt>
          <dd className="font-mono text-amber-950 select-all">{DEMO_MANAGER.email}</dd>
          <dt className="text-amber-800">Password</dt>
          <dd className="font-mono text-amber-950 select-all">{DEMO_MANAGER.password}</dd>
        </dl>
        <button
          type="button"
          onClick={fillDemoAccount}
          disabled={submitting}
          className="mt-3 rounded-md border border-amber-300 bg-white px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60"
        >
          Use demo account
        </button>
      </section>
    </AuthShell>
  )
}
