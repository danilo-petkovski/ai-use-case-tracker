import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { authErrorMessage } from './authErrors'
import type { Profile } from './types'

interface AuthContextValue {
  session: Session | null
  /** The logged-in user's profile row, or null while loading / logged out. */
  profile: Profile | null
  /** Set when the profile could not be loaded. */
  profileError: string | null
  /** True until we know whether someone is logged in (and their profile is loaded). */
  loading: boolean
  /** Logs out. Returns an error message, or null on success. */
  signOut: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface ProfileState {
  userId: string
  profile: Profile | null
  error: string | null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [profileState, setProfileState] = useState<ProfileState | null>(null)

  // Keep the session in sync with Supabase (login, logout, token refresh, other tabs).
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })

    // Do not call other Supabase methods inside this callback (it can deadlock);
    // the profile is loaded by the effect below instead.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setSessionLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Load the profile whenever the logged-in user changes.
  const userId = session?.user.id ?? null
  useEffect(() => {
    if (!userId) return
    let cancelled = false

    supabase
      .from('profiles')
      .select('id, full_name, department_id, role')
      .eq('id', userId)
      .single<Profile>()
      .then(({ data, error }) => {
        if (cancelled) return
        setProfileState({
          userId,
          profile: data,
          error: error ? `Could not load your profile: ${error.message}` : null,
        })
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  const current = userId && profileState?.userId === userId ? profileState : null
  const profileLoading = userId !== null && current === null

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut()
      return error ? authErrorMessage(error) : null
    } catch (error) {
      return authErrorMessage(error)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile: current?.profile ?? null,
      profileError: current?.error ?? null,
      loading: sessionLoading || profileLoading,
      signOut,
    }),
    [session, current, sessionLoading, profileLoading, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return context
}
