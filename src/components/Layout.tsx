import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../lib/AuthContext'
import { Footer } from './Footer'
import { ErrorMessage } from './ui'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
  }`

/** Header, page content and footer for every page behind login. */
export function Layout() {
  const { profile, profileError, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError(null)
    const error = await signOut()
    setSigningOut(false)
    if (error) {
      setSignOutError(error)
      return
    }
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-gray-900">AI Use-Case Tracker</span>
            <nav className="flex gap-1">
              <NavLink to="/" end className={navLinkClass}>
                My use cases
              </NavLink>
              {/* Convenience only: /review and /dashboard are also guarded, and the data by RLS. */}
              {profile?.role === 'manager' && (
                <>
                  <NavLink to="/review" className={navLinkClass}>
                    Review
                  </NavLink>
                  <NavLink to="/dashboard" className={navLinkClass}>
                    Dashboard
                  </NavLink>
                </>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {profile && (
              <span className="text-sm text-gray-700">
                {profile.full_name}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                    profile.role === 'manager' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {profile.role === 'manager' ? 'Manager' : 'Employee'}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
            >
              {signingOut ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 py-8">
        <ErrorMessage message={signOutError} />
        <ErrorMessage message={profileError} />
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
