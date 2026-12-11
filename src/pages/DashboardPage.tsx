import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { HoursByDepartmentCard } from '../components/dashboard/HoursByDepartmentCard'
import { MostUsedAiToolsCard } from '../components/dashboard/MostUsedAiToolsCard'
import { TotalHoursSavedCard } from '../components/dashboard/TotalHoursSavedCard'
import { UseCasesPerStatusCard } from '../components/dashboard/UseCasesPerStatusCard'
import { ErrorMessage } from '../components/ui'
import { dataErrorMessage } from '../lib/dataErrors'
import { listDepartments } from '../lib/useDepartments'
import { listUseCasesForDashboard } from '../lib/useCases'
import type { DashboardData } from '../lib/types'

/**
 * Manager-only dashboard. Loads the data once; every card computes its number
 * from that same snapshot (see src/lib/dashboardStats.ts), so cards never disagree.
 * Add cards with the new-dashboard-card skill.
 */
export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([listUseCasesForDashboard(), listDepartments()])
      .then(([useCasesResult, departmentsResult]) => {
        if (cancelled) return
        const loadError = useCasesResult.error ?? departmentsResult.error
        if (loadError) {
          setError(`Could not load the dashboard. ${dataErrorMessage(loadError)}`)
          return
        }
        setData({ useCases: useCasesResult.data ?? [], departments: departmentsResult.data ?? [] })
      })
      .catch((caught) => {
        if (!cancelled) setError(`Could not load the dashboard. ${dataErrorMessage(caught)}`)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-600">How much time AI saves the company. Refresh the page for the latest numbers.</p>
      </div>

      <ErrorMessage message={error} />

      {!data && !error && (
        <p className="rounded-lg bg-white p-6 text-gray-600 shadow-sm ring-1 ring-gray-200" role="status">
          Loading the dashboard…
        </p>
      )}

      {data && <DashboardGrid data={data} />}
    </section>
  )
}

function DashboardGrid({ data }: { data: DashboardData }) {
  // Cards in display order. Each gets the loaded data: <SomeCard key="some" data={data} />.
  const cards: ReactNode[] = [
    <TotalHoursSavedCard key="total-hours" data={data} />,
    <UseCasesPerStatusCard key="per-status" data={data} />,
    <HoursByDepartmentCard key="hours-by-department" data={data} />,
    <MostUsedAiToolsCard key="ai-tools" data={data} />,
  ]

  const useCaseCount = data.useCases.length
  const departmentCount = data.departments.length

  return (
    <>
      <p className="text-xs text-gray-500">
        Based on {useCaseCount} use case{useCaseCount === 1 ? '' : 's'} across {departmentCount} department
        {departmentCount === 1 ? '' : 's'}.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.length > 0 ? (
          cards
        ) : (
          <p className="rounded-lg border-2 border-dashed border-gray-200 p-10 text-center text-sm text-gray-500 sm:col-span-2 lg:col-span-3">
            No cards yet.
          </p>
        )}
      </div>
    </>
  )
}
