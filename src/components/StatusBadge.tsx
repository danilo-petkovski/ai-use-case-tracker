import type { Status } from '../lib/types'

const STATUS_STYLES: Record<Status, string> = {
  Idea: 'bg-gray-100 text-gray-700 ring-gray-200',
  Testing: 'bg-blue-50 text-blue-700 ring-blue-200',
  'In use': 'bg-green-50 text-green-700 ring-green-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  )
}
