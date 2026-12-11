import { useState } from 'react'
import type { FormEvent } from 'react'
import { MANAGER_COMMENT_MAX_LENGTH, STATUSES } from '../lib/constants'
import { dataErrorMessage } from '../lib/dataErrors'
import { formatHours } from '../lib/format'
import { reviewUseCase } from '../lib/useCases'
import type { ReviewUseCase, Status } from '../lib/types'
import { StatusBadge } from './StatusBadge'
import { ErrorMessage, inputClass } from './ui'

interface ReviewCardProps {
  useCase: ReviewUseCase
  onSaved: (updated: ReviewUseCase) => void
}

/** One use case on the Review page, with inline status and comment editing. */
export function ReviewCard({ useCase, onSaved }: ReviewCardProps) {
  const [status, setStatus] = useState<Status>(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const statusId = `status-${useCase.id}`
  const commentId = `comment-${useCase.id}`
  const changed = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSaved(false)

    const trimmed = comment.trim()
    if (trimmed.length > MANAGER_COMMENT_MAX_LENGTH) {
      setError(`Keep the comment under ${MANAGER_COMMENT_MAX_LENGTH} characters.`)
      return
    }

    setSaving(true)
    try {
      const { data, error: saveError } = await reviewUseCase(useCase.id, {
        status,
        manager_comment: trimmed === '' ? null : trimmed,
      })
      if (saveError) {
        setError(`Could not save the review. ${dataErrorMessage(saveError)}`)
        return
      }
      if (!data) {
        setError('This use case no longer exists. It may have been deleted by its author.')
        return
      }
      setComment(data.manager_comment ?? '')
      setSaved(true)
      onSaved(data)
    } catch (caught) {
      setError(`Could not save the review. ${dataErrorMessage(caught)}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-gray-200">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{useCase.title}</h2>
          <p className="mt-0.5 text-sm text-gray-600">
            <span className="font-medium text-gray-800">{useCase.author?.full_name ?? 'Unknown author'}</span>
            {' · '}
            {useCase.department?.name ?? 'No department'}
            {' · '}
            {useCase.ai_tool}
            {' · '}
            <span className="tabular-nums">{formatHours(useCase.hours_saved_per_week)} h/week</span>
            {' · '}
            <time dateTime={useCase.created_at}>{new Date(useCase.created_at).toLocaleDateString()}</time>
          </p>
        </div>
        <StatusBadge status={useCase.status} />
      </header>

      <p className="mt-3 whitespace-pre-line text-sm text-gray-700">{useCase.problem}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3 border-t border-gray-100 pt-4">
        <ErrorMessage message={error} />

        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <div className="space-y-1">
            <label htmlFor={statusId} className="block text-sm font-medium text-gray-700">
              Status
            </label>
            <select
              id={statusId}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as Status)
                setSaved(false)
              }}
              disabled={saving}
              className={inputClass}
            >
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor={commentId} className="block text-sm font-medium text-gray-700">
              Manager comment <span className="font-normal text-gray-500">(optional)</span>
            </label>
            <textarea
              id={commentId}
              rows={2}
              maxLength={MANAGER_COMMENT_MAX_LENGTH}
              value={comment}
              onChange={(event) => {
                setComment(event.target.value)
                setSaved(false)
              }}
              disabled={saving}
              className={inputClass}
              placeholder="Feedback for the author"
            />
            <p className="text-right text-xs text-gray-500 tabular-nums">
              {comment.length}/{MANAGER_COMMENT_MAX_LENGTH}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          {saved && !changed && (
            <span role="status" className="text-sm font-medium text-green-700">
              Saved
            </span>
          )}
          <button
            type="submit"
            disabled={!changed || saving}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save review'}
          </button>
        </div>
      </form>
    </article>
  )
}
