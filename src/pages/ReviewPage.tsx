import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ReviewCard } from '../components/ReviewCard'
import { ErrorMessage, inputClass } from '../components/ui'
import { STATUSES } from '../lib/constants'
import { dataErrorMessage } from '../lib/dataErrors'
import { useDepartments } from '../lib/useDepartments'
import { listAllUseCases } from '../lib/useCases'
import type { ReviewUseCase, Status } from '../lib/types'

function parseStatus(value: string | null): Status | '' {
  return STATUSES.find((status) => status === value) ?? ''
}

/** Manager-only: every use case from every employee, with filters and inline review. */
export function ReviewPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  // Filters live in the URL (?status=…&department=…): a refresh keeps them.
  const status = parseStatus(searchParams.get('status'))
  const departmentId = searchParams.get('department') ?? ''
  const { departments, error: departmentsError } = useDepartments()

  const [useCases, setUseCases] = useState<ReviewUseCase[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    listAllUseCases({ status: status || undefined, departmentId: departmentId || undefined }).then(
      ({ data, error: loadError }) => {
        if (cancelled) return
        if (loadError) {
          setError(`Could not load the use cases. ${dataErrorMessage(loadError)}`)
          setUseCases([])
        } else {
          setUseCases(data ?? [])
        }
        setLoading(false)
      },
    )
    return () => {
      cancelled = true
    }
  }, [status, departmentId])

  function setFilter(key: 'status' | 'department', value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next)
  }

  // Replace the saved card's data in place. It stays visible even if it no
  // longer matches the filter, so cards don't jump away while reviewing.
  function handleSaved(updated: ReviewUseCase) {
    setUseCases((current) => current.map((item) => (item.id === updated.id ? updated : item)))
  }

  const filtered = status !== '' || departmentId !== ''

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Review</h1>
        <p className="text-sm text-gray-600">All use cases from all employees, newest first.</p>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <div className="space-y-1">
          <label htmlFor="filter-status" className="block text-sm font-medium text-gray-700">
            Status
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(event) => setFilter('status', event.target.value)}
            className={`${inputClass} w-44`}
          >
            <option value="">All statuses</option>
            {STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-department" className="block text-sm font-medium text-gray-700">
            Department
          </label>
          <select
            id="filter-department"
            value={departmentId}
            onChange={(event) => setFilter('department', event.target.value)}
            className={`${inputClass} w-44`}
          >
            <option value="">All departments</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>

        {filtered && (
          <button
            type="button"
            onClick={() => setSearchParams(new URLSearchParams())}
            className="pb-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
          >
            Clear filters
          </button>
        )}

        {!loading && !error && (
          <p className="ml-auto pb-2 text-sm text-gray-600" aria-live="polite">
            {useCases.length} use case{useCases.length === 1 ? '' : 's'}
            {filtered ? ' matching your filters' : ''}
          </p>
        )}
      </div>

      <ErrorMessage message={departmentsError} />
      <ErrorMessage message={error} />

      {loading ? (
        <p className="rounded-lg bg-white p-6 text-gray-600 shadow-sm ring-1 ring-gray-200" role="status">
          Loading use cases…
        </p>
      ) : useCases.length === 0 && !error ? (
        <div className="rounded-lg bg-white p-10 text-center shadow-sm ring-1 ring-gray-200">
          <p className="font-medium text-gray-900">
            {filtered ? 'No use cases match these filters.' : 'No use cases yet.'}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams())}
              className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {useCases.map((useCase) => (
            <ReviewCard key={useCase.id} useCase={useCase} onSaved={handleSaved} />
          ))}
        </div>
      )}
    </section>
  )
}
