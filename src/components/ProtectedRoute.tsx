import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/AuthContext'
import { FullPageMessage } from './ui'

/**
 * Wraps the pages behind login. Logged-out visitors are sent to /login,
 * which sends them back here after they log in.
 * This is UX only: the data itself is protected by RLS in Postgres.
 */
export function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <FullPageMessage>Loading…</FullPageMessage>
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
