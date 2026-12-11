import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { StatusBadge } from '../components/StatusBadge'
import { ErrorMessage, SuccessMessage } from '../components/ui'
import { useAuth } from '../lib/AuthContext'
import { dataErrorMessage } from '../lib/dataErrors'
import { formatHours } from '../lib/format'
import { departmentNames, useDepartments } from '../lib/useDepartments'
import { deleteMyUseCase, listMyUseCases } from '../lib/useCases'
import type { UseCase } from '../lib/types'

const buttonLinkClass =
  'inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm ' +
  'hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300'

export function MyUseCasesPage() {
  const { session } = useAuth()
  const userId = session!.user.id // ProtectedRoute guarantees a session
  const location = useLocation()
  const navigate = useNavigate()
  const { departments } = useDepartments()
  const departmentName = departmentNames(departments)

  const [useCases, setUseCases] = useState<UseCase[]>([])
  const [loading, setLoading] = useState(true)
  // Messages passed by other pages: flash after a create / save,
  // flashError when ManagerRoute sent an employee here.
  const passed = location.state as { flash?: string; flashError?: string } | null
  const [error, setError] = useState<string | null>(passed?.flashError ?? null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(passed?.flash ?? null)

  // Clear the message from history, so a refresh does not show it again.
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  useEffect(() => {
    let cancelled = false
    listMyUseCases(userId).then(({ data, error: loadError }) => {
      if (cancelled) return
      if (loadError) setError(`Could not load your use cases. ${dataErrorMessage(loadError)}`)
      else setUseCases(data ?? [])
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  async function handleDelete(useCase: UseCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return

    setDeletingId(useCase.id)
    setError(null)
    setFlash(null)
    try {
      const { data, error: deleteError } = await deleteMyUseCase(useCase.id, userId)
      if (deleteError) {
        setError(`Could not delete the use case. ${dataErrorMessage(deleteError)}`)
        return
      }
      setUseCases((current) => current.filter((item) => item.id !== useCase.id))
      setFlash(data ? `Deleted "${useCase.title}".` : 'That use case was already deleted.')
    } catch (caught) {
      setError(`Could not delete the use case. ${dataErrorMessage(caught)}`)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">My use cases</h1>
          <p className="text-sm text-gray-600">The ways you use AI at work, newest first.</p>
        </div>
        <Link to="/use-cases/new" className={buttonLinkClass}>
          New use case
        </Link>
      </div>

      <SuccessMessage message={flash} />
      <ErrorMessage message={error} />

      {loading ? (
        <p className="rounded-lg bg-white p-6 text-gray-600 shadow-sm ring-1 ring-gray-200" role="status">
          Loading your use cases…
        </p>
      ) : useCases.length === 0 && !error ? (
        <div className="rounded-lg bg-white p-10 text-center shadow-sm ring-1 ring-gray-200">
          <p className="font-medium text-gray-900">You haven't logged any use cases yet.</p>
          <p className="mt-1 text-sm text-gray-600">Add the first way AI saves you time at work.</p>
          <Link to="/use-cases/new" className={`${buttonLinkClass} mt-4`}>
            New use case
          </Link>
        </div>
      ) : useCases.length > 0 ? (
        <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-gray-200">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">AI tool</th>
                <th scope="col" className="px-4 py-3">Department</th>
                <th scope="col" className="px-4 py-3 text-right">Hours / week</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {useCases.map((useCase) => (
                <tr key={useCase.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{useCase.title}</p>
                    <p className="mt-1 whitespace-pre-line break-words text-gray-700">{useCase.problem}</p>
                    {useCase.manager_comment && (
                      <p className="mt-1 text-gray-500">
                        <span className="font-medium text-gray-600">Manager:</span> {useCase.manager_comment}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700">{useCase.ai_tool}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                    {departmentName.get(useCase.department_id) ?? '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-gray-700">
                    {formatHours(useCase.hours_saved_per_week)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={useCase.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      to={`/use-cases/${useCase.id}/edit`}
                      className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(useCase)}
                      disabled={deletingId !== null}
                      className="ml-4 font-medium text-red-600 hover:text-red-800 hover:underline disabled:opacity-50"
                    >
                      {deletingId === useCase.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}
