import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../lib/AuthContext'

/**
 * Wraps manager-only pages (inside ProtectedRoute, so the profile is loaded).
 * Everyone else is sent to "My use cases" with a message.
 * This is UX only: RLS and the protect_use_case_columns trigger protect the data.
 */
export function ManagerRoute() {
  const { profile } = useAuth()

  if (profile?.role !== 'manager') {
    return <Navigate to="/" replace state={{ flashError: 'Only managers can open that page.' }} />
  }

  return <Outlet />
}
