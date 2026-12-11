import { inUse, totalHoursSaved } from '../../lib/dashboardStats'
import { formatHours } from '../../lib/format'
import type { DashboardData } from '../../lib/types'
import { CardNumber, DashboardCard } from './DashboardCard'

/** Headline number: hours saved per week by use cases that are in use. */
export function TotalHoursSavedCard({ data }: { data: DashboardData }) {
  const nothingInUse = inUse(data.useCases).length === 0

  return (
    <DashboardCard
      title="Hours saved per week"
      description="Only use cases with status In use"
      empty={nothingInUse ? 'No use cases are in use yet, so no hours are saved yet.' : null}
    >
      <CardNumber value={formatHours(totalHoursSaved(data))} unit="hours / week" />
    </DashboardCard>
  )
}
