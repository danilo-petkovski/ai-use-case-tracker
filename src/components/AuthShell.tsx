import type { ReactNode } from 'react'
import { Footer } from './Footer'

/** Centered card layout for the public login and sign-up pages. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">AI Use-Case Tracker</p>
            <h1 className="mt-1 text-2xl font-semibold text-gray-900">{title}</h1>
          </div>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}
