import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { StatusBadge } from '../components/StatusBadge'
import { ErrorMessage, Field, inputClass, primaryButtonClass } from '../components/ui'
import { useAuth } from '../lib/AuthContext'
import { AI_TOOLS } from '../lib/constants'
import { dataErrorMessage } from '../lib/dataErrors'
import { useDepartments } from '../lib/useDepartments'
import { createUseCase, getMyUseCase, updateMyUseCase } from '../lib/useCases'
import type { AiTool, UseCase, UseCaseInput } from '../lib/types'

const secondaryButtonClass =
  'inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 font-medium ' +
  'text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-200'

interface FormValues {
  title: string
  problem: string
  aiTool: AiTool | ''
  departmentId: string
  hours: string // kept as typed; parsed on submit
}

function validate(values: FormValues): string | UseCaseInput {
  if (!values.title.trim()) return 'Enter a title.'
  if (!values.problem.trim()) return 'Describe the problem it solves.'
  if (!values.aiTool) return 'Choose the AI tool you used.'
  if (!values.departmentId) return 'Choose a department.'
  const hours = Number(values.hours)
  if (values.hours.trim() === '' || !Number.isFinite(hours) || hours < 0) {
    return 'Enter the hours saved per week as a number, 0 or more.'
  }
  return {
    title: values.title.trim(),
    problem: values.problem.trim(),
    ai_tool: values.aiTool,
    department_id: values.departmentId,
    hours_saved_per_week: hours,
  }
}

/** Create (/use-cases/new) and edit (/use-cases/:id/edit) one of your own use cases. */
export function UseCaseFormPage() {
  const { id } = useParams()
  // key: a fresh form for every use case, so state never carries over between them.
  return <UseCaseForm key={id ?? 'new'} id={id} />
}

function UseCaseForm({ id }: { id: string | undefined }) {
  const isEdit = id !== undefined
  const { session, profile } = useAuth()
  const userId = session!.user.id // ProtectedRoute guarantees a session
  const navigate = useNavigate()
  const { departments, loading: departmentsLoading, error: departmentsError } = useDepartments()

  const [values, setValues] = useState<FormValues>({
    title: '',
    problem: '',
    aiTool: '',
    departmentId: profile?.department_id ?? '',
    hours: '',
  })
  const [existing, setExisting] = useState<UseCase | null>(null)
  const [loading, setLoading] = useState(isEdit)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Edit mode: load the use case (only if it is the user's own).
  useEffect(() => {
    if (!id) return
    let cancelled = false
    getMyUseCase(id, userId).then(({ data, error: fetchError }) => {
      if (cancelled) return
      if (fetchError) {
        setLoadError(`Could not load the use case. ${dataErrorMessage(fetchError)}`)
      } else if (!data) {
        setNotFound(true)
      } else {
        setExisting(data)
        setValues({
          title: data.title,
          problem: data.problem,
          aiTool: data.ai_tool,
          departmentId: data.department_id,
          hours: String(data.hours_saved_per_week),
        })
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [id, userId])

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const result = validate(values)
    if (typeof result === 'string') {
      setError(result)
      return
    }

    setSaving(true)
    try {
      if (id) {
        const { data, error: saveError } = await updateMyUseCase(id, userId, result)
        if (saveError) {
          setError(`Could not save your changes. ${dataErrorMessage(saveError)}`)
          return
        }
        if (!data) {
          setError('This use case no longer exists. It may have been deleted.')
          return
        }
        navigate('/', { state: { flash: `Saved "${result.title}".` } })
      } else {
        const { error: saveError } = await createUseCase(result)
        if (saveError) {
          setError(`Could not create the use case. ${dataErrorMessage(saveError)}`)
          return
        }
        navigate('/', { state: { flash: `Created "${result.title}". Its status is Idea until a manager reviews it.` } })
      }
    } catch (caught) {
      setError(`Could not save. ${dataErrorMessage(caught)}`)
    } finally {
      setSaving(false)
    }
  }

  const backLink = (
    <Link to="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline">
      ← Back to my use cases
    </Link>
  )

  if (loading) {
    return (
      <p className="text-gray-600" role="status">
        Loading the use case…
      </p>
    )
  }

  if (notFound || loadError) {
    return (
      <section className="space-y-4">
        {backLink}
        {loadError ? (
          <ErrorMessage message={loadError} />
        ) : (
          <div className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200">
            <h1 className="text-xl font-semibold text-gray-900">Use case not found</h1>
            <p className="mt-1 text-gray-600">It doesn't exist, was deleted, or belongs to someone else.</p>
          </div>
        )}
      </section>
    )
  }

  const disabled = saving || departmentsLoading

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      {backLink}
      <h1 className="text-2xl font-semibold text-gray-900">{isEdit ? 'Edit use case' : 'New use case'}</h1>

      {existing && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700">Status:</span>
            <StatusBadge status={existing.status} />
          </div>
          <p className="mt-2 text-gray-700">
            <span className="font-medium">Manager comment:</span>{' '}
            {existing.manager_comment ?? <span className="text-gray-500">No comment yet.</span>}
          </p>
          <p className="mt-2 text-xs text-gray-500">Only a manager can change the status and the comment.</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-gray-200"
      >
        <ErrorMessage message={departmentsError} />
        <ErrorMessage message={error} />

        <Field id="title" label="Title">
          <input
            id="title"
            type="text"
            required
            value={values.title}
            onChange={(event) => update('title', event.target.value)}
            disabled={disabled}
            className={inputClass}
            placeholder="e.g. Drafting customer follow-up emails"
          />
        </Field>

        <Field id="problem" label="Problem it solves">
          <textarea
            id="problem"
            required
            rows={5}
            value={values.problem}
            onChange={(event) => update('problem', event.target.value)}
            disabled={disabled}
            className={inputClass}
            placeholder="What did this take before, and how does AI help?"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="ai-tool" label="AI tool used">
            <select
              id="ai-tool"
              required
              value={values.aiTool}
              onChange={(event) => update('aiTool', event.target.value as AiTool)}
              disabled={disabled}
              className={inputClass}
            >
              <option value="" disabled>
                Choose a tool
              </option>
              {AI_TOOLS.map((tool) => (
                <option key={tool} value={tool}>
                  {tool}
                </option>
              ))}
            </select>
          </Field>

          <Field id="department" label="Department">
            <select
              id="department"
              required
              value={values.departmentId}
              onChange={(event) => update('departmentId', event.target.value)}
              disabled={disabled}
              className={inputClass}
            >
              <option value="" disabled>
                {departmentsLoading ? 'Loading departments…' : 'Choose a department'}
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field id="hours" label="Hours saved per week" hint="0 or more. Decimals are fine, e.g. 1.5.">
          <input
            id="hours"
            type="number"
            inputMode="decimal"
            min={0}
            step={0.5}
            required
            value={values.hours}
            onChange={(event) => update('hours', event.target.value)}
            disabled={disabled}
            className={`${inputClass} sm:max-w-40`}
          />
        </Field>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Link to="/" className={secondaryButtonClass}>
            Cancel
          </Link>
          <button type="submit" disabled={disabled} className={`${primaryButtonClass} sm:w-auto`}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create use case'}
          </button>
        </div>
      </form>
    </section>
  )
}
