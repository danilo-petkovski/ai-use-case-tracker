import { useCasesPerStatus } from '../../lib/dashboardStats'
import type { DashboardData } from '../../lib/types'
import { CardRows, DashboardCard } from './DashboardCard'

/** How many use cases are in each status, in workflow order, zeros included. */
export function UseCasesPerStatusCard({ data }: { data: DashboardData }) {
  const rows = useCasesPerStatus(data).map(({ status, count }) => ({
    label: status,
    value: count.toLocaleString(),
  }))

  return (
    <DashboardCard
      title="Use cases per status"
      description={`All ${data.useCases.length.toLocaleString()} use cases, every status`}
      empty={data.useCases.length === 0 ? 'No use cases have been logged yet.' : null}
    >
      <CardRows rows={rows} labelHeader="Status" valueHeader="Use cases" />
    </DashboardCard>
  )
}
