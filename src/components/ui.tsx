import type { ReactNode } from 'react'

// Small shared UI pieces used by the forms and pages.

export const inputClass =
  'block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 shadow-sm ' +
  'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 ' +
  'disabled:bg-gray-100 disabled:text-gray-500'

export const primaryButtonClass =
  'inline-flex w-full items-center justify-center rounded-md bg-indigo-600 px-4 py-2 font-medium text-white ' +
  'shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 ' +
  'disabled:cursor-not-allowed disabled:opacity-60'

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

/** An error box. Announced by screen readers when it appears. */
export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </div>
  )
}

/** A confirmation box, for example after saving. */
export function SuccessMessage({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="status" className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
      {message}
    </div>
  )
}

export function FullPageMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-600" role="status">
      {children}
    </div>
  )
}
