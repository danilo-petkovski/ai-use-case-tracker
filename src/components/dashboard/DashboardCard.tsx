import type { ReactNode } from 'react'

interface DashboardCardProps {
  title: string
  /** One short line under the title saying what is counted, e.g. "Only use cases in use". */
  description?: string
  /** When set, the card shows this message instead of its content (nothing to count). */
  empty?: string | null
  /** Use cards that need more room (tables) can span two grid columns. */
  wide?: boolean
  children?: ReactNode
}

/** The frame every dashboard card uses. */
export function DashboardCard({ title, description, empty, wide = false, children }: DashboardCardProps) {
  return (
    <section
      className={`flex flex-col rounded-lg bg-white p-5 shadow-sm ring-1 ring-gray-200 ${wide ? 'sm:col-span-2' : ''}`}
    >
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-gray-500">{description}</p>}
      <div className="mt-4 flex-1">
        {empty ? <p className="text-sm text-gray-500">{empty}</p> : children}
      </div>
    </section>
  )
}

/** A single big number, e.g. <CardNumber value="42" unit="hours / week" />. */
export function CardNumber({ value, unit }: { value: string; unit?: string }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className="text-4xl font-semibold tabular-nums text-gray-900">{value}</span>
      {unit && <span className="text-sm text-gray-500">{unit}</span>}
    </p>
  )
}

export interface CardRow {
  label: string
  value: string
}

/** A two-column list of labels and values, e.g. use cases per status. */
export function CardRows({ rows, labelHeader, valueHeader }: { rows: CardRow[]; labelHeader: string; valueHeader: string }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
          <th scope="col" className="pb-2">{labelHeader}</th>
          <th scope="col" className="pb-2 text-right">{valueHeader}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {rows.map((row) => (
          <tr key={row.label}>
            <td className="py-2 text-gray-700">{row.label}</td>
            <td className="py-2 text-right font-medium tabular-nums text-gray-900">{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
