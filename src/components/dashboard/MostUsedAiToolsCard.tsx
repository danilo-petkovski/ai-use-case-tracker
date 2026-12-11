import { useCasesPerAiTool } from '../../lib/dashboardStats'
import type { DashboardData } from '../../lib/types'
import { CardRows, DashboardCard } from './DashboardCard'

/** Use cases per AI tool, all statuses, every tool listed, most used first. */
export function MostUsedAiToolsCard({ data }: { data: DashboardData }) {
  const rows = useCasesPerAiTool(data).map(({ tool, count }) => ({
    label: tool,
    value: count.toLocaleString(),
  }))

  return (
    <DashboardCard
      title="Most used AI tools"
      description="Use cases per tool, all statuses"
      empty={data.useCases.length === 0 ? 'No use cases have been logged yet.' : null}
    >
      <CardRows rows={rows} labelHeader="AI tool" valueHeader="Use cases" />
    </DashboardCard>
  )
}
