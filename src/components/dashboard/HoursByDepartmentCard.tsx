import { hoursByDepartment, inUse } from '../../lib/dashboardStats'
import { formatHours } from '../../lib/format'
import type { DashboardData } from '../../lib/types'
import { CardRows, DashboardCard } from './DashboardCard'

/** Hours saved per week per department, In use only, every department listed. */
export function HoursByDepartmentCard({ data }: { data: DashboardData }) {
  const nothingInUse = inUse(data.useCases).length === 0
  const rows = hoursByDepartment(data).map(({ name, hours }) => ({
    label: name,
    value: formatHours(hours),
  }))

  return (
    <DashboardCard
      title="Hours saved per week by department"
      description="Only use cases with status In use"
      empty={nothingInUse ? 'No use cases are in use yet, so no department saves hours yet.' : null}
    >
      <CardRows rows={rows} labelHeader="Department" valueHeader="Hours / week" />
    </DashboardCard>
  )
}
