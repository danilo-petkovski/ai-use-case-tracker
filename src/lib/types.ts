// Row types for the tables in supabase/migrations/. Keep in sync with the schema.

export type Role = 'employee' | 'manager'

export interface Department {
  id: string
  name: string
}

export interface Profile {
  id: string
  full_name: string
  department_id: string | null
  role: Role
}
