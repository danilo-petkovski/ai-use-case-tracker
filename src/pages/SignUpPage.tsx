import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { AuthShell } from '../components/AuthShell'
import { ErrorMessage, Field, FullPageMessage, inputClass, primaryButtonClass } from '../components/ui'
import { useAuth } from '../lib/AuthContext'
import { authErrorMessage } from '../lib/authErrors'
import { supabase } from '../lib/supabase'
import type { Department } from '../lib/types'

const MIN_PASSWORD_LENGTH = 6 // Supabase Auth's default minimum
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignUpPage() {
  const { session, loading } = useAuth()

  const [departments, setDepartments] = useState<Department[]>([])
  const [departmentsLoading, setDepartmentsLoading] = useState(true)
  const [departmentsError, setDepartmentsError] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Departments are readable by anonymous visitors (see the RLS migration).
  useEffect(() => {
    let cancelled = false
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error: loadError }) => {
        if (cancelled) return
        if (loadError) {
          setDepartmentsError(`Could not load departments: ${loadError.message}. Refresh the page to try again.`)
        } else {
          setDepartments(data ?? [])
        }
        setDepartmentsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Logged in (also right after a successful sign-up): go to the app.
  if (session && !loading) {
    return <Navigate to="/" replace />
  }
  if (loading && !submitting) {
    return <FullPageMessage>Loading…</FullPageMessage>
  }

  function validate(): string | null {
    if (!fullName.trim()) return 'Enter your full name.'
    if (!departmentId) return 'Choose your department.'
    if (!EMAIL_PATTERN.test(email.trim())) return 'Please enter a valid email address.'
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
    }
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // Read by the on_auth_user_created trigger to create the profile.
        options: { data: { full_name: fullName.trim(), department_id: departmentId } },
      })

      if (signUpError) {
        setError(authErrorMessage(signUpError))
      } else if (data.user && data.user.identities?.length === 0) {
        // With email confirmation on, Supabase hides "already registered" this way.
        setError('An account with this email already exists. Log in instead.')
      } else if (!data.session) {
        // Email confirmation should be off (see CLAUDE.md); say so instead of failing silently.
        setNotice('Account created. Check your email to confirm it, then log in.')
      }
      // With a session, the auth state changes and the <Navigate> above takes over.
    } catch (caught) {
      setError(authErrorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  const formDisabled = submitting || departmentsLoading || departmentsError !== null

  return (
    <AuthShell title="Create an account">
      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <ErrorMessage message={departmentsError} />
        <ErrorMessage message={error} />
        {notice && (
          <div role="status" className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
            {notice}
          </div>
        )}

        <Field id="full-name" label="Full name" hint="Shown to your manager next to your use cases.">
          <input
            id="full-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            disabled={formDisabled}
            className={inputClass}
          />
        </Field>

        <Field id="department" label="Department">
          <select
            id="department"
            required
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            disabled={formDisabled}
            className={inputClass}
          >
            <option value="" disabled>
              {departmentsLoading ? 'Loading departments…' : 'Choose your department'}
            </option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </Field>

        <Field id="email" label="Email">
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={formDisabled}
            className={inputClass}
          />
        </Field>

        <Field id="password" label="Password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={formDisabled}
            className={inputClass}
          />
        </Field>

        <button type="submit" disabled={formDisabled} className={primaryButtonClass}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>

        <p className="text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
