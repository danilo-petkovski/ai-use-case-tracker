import { useEffect, useState } from 'react'
import { dataErrorMessage } from './dataErrors'
import { supabase } from './supabase'
import type { Department } from './types'

interface DepartmentsState {
  departments: Department[]
  loading: boolean
  error: string | null
}

/** All departments, sorted by name. Readable logged out too (sign-up page). */
export function listDepartments() {
  return supabase
    .from('departments')
    .select('id, name')
    .order('name')
    .overrideTypes<Department[], { merge: false }>()
}

/** Loads all departments, sorted by name. Works logged out too (sign-up page). */
export function useDepartments(): DepartmentsState {
  const [state, setState] = useState<DepartmentsState>({ departments: [], loading: true, error: null })

  useEffect(() => {
    let cancelled = false
    listDepartments().then(({ data, error }) => {
        if (cancelled) return
        setState({
          departments: data ?? [],
          loading: false,
          error: error
            ? `Could not load departments. ${dataErrorMessage(error)} Refresh the page to try again.`
            : null,
        })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}

/** Lookup table from department id to name. */
export function departmentNames(departments: Department[]): Map<string, string> {
  return new Map(departments.map((department) => [department.id, department.name]))
}
