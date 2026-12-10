import { useAuth } from '../lib/AuthContext'

// Placeholder: replaced by the "My use cases" list on feature/use-case-form.
export function HomePage() {
  const { profile } = useAuth()

  return (
    <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
      <h1 className="text-xl font-semibold text-gray-900">My use cases</h1>
      <p className="mt-2 text-gray-600">
        {profile ? `Welcome, ${profile.full_name}. ` : ''}Your use cases will appear here.
      </p>
    </section>
  )
}
