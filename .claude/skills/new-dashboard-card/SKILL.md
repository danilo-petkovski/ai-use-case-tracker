---
name: new-dashboard-card
description: Add one number (a card) to the manager Dashboard of the AI Use-Case Tracker, following the project's conventions. Use when asked to add, change or fix a dashboard card or metric, such as total hours saved, use cases per status, hours by department, or most used AI tools.
---

# Add a dashboard card

The manager Dashboard (`/dashboard`, `src/pages/DashboardPage.tsx`) loads its data **once** and passes it to every card. A card never queries Supabase itself. It computes its number from that shared data, so all cards always agree with each other.

Adding a card touches three places:

| What | Where |
| ---- | ----- |
| The calculation | `src/lib/dashboardStats.ts`: a plain function |
| The card component | `src/components/dashboard/<Name>Card.tsx`, built on `DashboardCard` |
| Its place on the page | the `cards` array in `DashboardGrid`, `src/pages/DashboardPage.tsx` |

## Before you start

- Read `CLAUDE.md`, sections "Manager: Dashboard" and "Database schema".
- Decide, and say to the user, exactly **which use cases the number counts**. If the request is ambiguous ("most used AI tools": all statuses, or only `In use`?), ask instead of guessing. Whatever you choose goes in the card's `description`.

## The data you get

`DashboardData` (`src/lib/types.ts`):

```ts
interface DashboardData {
  useCases: DashboardUseCase[]  // every use case: id, status, ai_tool, department_id, hours_saved_per_week
  departments: Department[]     // every department: id, name (sorted by name)
}
```

If a card needs a column that is not there, add it to the select in `listUseCasesForDashboard()` (`src/lib/useCases.ts`) and to `DashboardUseCase`. Keep it to what the cards need.

## Rules for the numbers

1. **"Hours saved" counts only status `'In use'`.** Always filter with `inUse(useCases)` from `dashboardStats.ts` before summing hours. Ideas, tests and rejected use cases save no time yet. Never write the filter again by hand.
2. **Sum hours with `sumHours(...)`** (it applies `Number()`), and display them with `formatHours()` from `src/lib/format.ts`: at most 2 decimals.
3. **Use the exact values from `src/lib/constants.ts`.** Never retype them:
   - `STATUSES` = `Idea`, `Testing`, `In use`, `Rejected`. Note the space in `In use`.
   - `AI_TOOLS` = `ChatGPT`, `Claude`, `Copilot`, `Gemini`, `Other`.
4. **Show every category, including zeros**, when the card is a breakdown. Loop over `STATUSES`, `AI_TOOLS` or `data.departments`, not over the values that happen to appear in the data. A department with 0 hours is information.
5. **Sort breakdowns** by value, highest first, then by label. For per-status cards, keep the `STATUSES` order instead (it is the workflow order).
6. Department names come from `data.departments` (by `department_id`), never from hard-coded names.

## Step 1: the calculation (`src/lib/dashboardStats.ts`)

A pure function from `DashboardData` to the number or rows. It makes no queries and has no React in it.

```ts
/** Total hours saved per week, counting only use cases with status 'In use'. */
export function totalHoursSaved(data: DashboardData): number {
  return sumHours(inUse(data.useCases))
}

/** Hours saved per week by department ('In use' only), every department included. */
export function hoursByDepartment(data: DashboardData): { name: string; hours: number }[] {
  const active = inUse(data.useCases)
  return data.departments
    .map((department) => ({
      name: department.name,
      hours: sumHours(active.filter((useCase) => useCase.department_id === department.id)),
    }))
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name))
}
```

## Step 2: the card (`src/components/dashboard/<Name>Card.tsx`)

Use the frame from `DashboardCard.tsx`:

- `DashboardCard`: props `title`, `description` (one line saying what is counted), `empty` (message shown instead of the content), `wide` (span two columns, for tables).
- `CardNumber` shows one big value with an optional unit.
- `CardRows` shows a label/value table.

```tsx
import { formatHours } from '../../lib/format'
import { inUse, totalHoursSaved } from '../../lib/dashboardStats'
import type { DashboardData } from '../../lib/types'
import { CardNumber, DashboardCard } from './DashboardCard'

export function TotalHoursSavedCard({ data }: { data: DashboardData }) {
  const nothingInUse = inUse(data.useCases).length === 0
  return (
    <DashboardCard
      title="Hours saved per week"
      description="Only use cases with status In use"
      empty={nothingInUse ? 'No use cases are in use yet.' : null}
    >
      <CardNumber value={formatHours(totalHoursSaved(data))} unit="hours / week" />
    </DashboardCard>
  )
}
```

### Empty state

Set `empty` whenever **there is nothing to count**. Examples: no use cases at all, or (for hours) no `In use` use cases. Write a sentence that says why, for example "No use cases are in use yet." Do **not** show a bare `0` or an empty table in that case; it looks like a bug or like a real result. A computed `0` over data that does exist (a department with 0 hours in a table) is fine and should be shown.

## Step 3: put it on the page (`src/pages/DashboardPage.tsx`)

Add the card to the `cards` array in `DashboardGrid`, in display order. Every card needs a `key` and the shared `data`:

```tsx
const cards: ReactNode[] = [
  <TotalHoursSavedCard key="total-hours" data={data} />,
]
```

The headline number goes first. Breakdown tables go after it, with `wide` if they need the room.

## Step 4: check the number against Supabase

Never trust a card until it matches the database.

1. Run the matching query in the Supabase SQL editor. If the Supabase MCP server is connected, `execute_sql` works too (read-only).
2. Log in as the demo manager (credentials in `src/lib/demoAccount.ts`), open `/dashboard`, and compare. Numbers are rounded to 2 decimals on screen.
3. Change a status on `/review` (for example `Testing` → `In use`), refresh the dashboard, and check that the number moves by the right amount. Then change it back.

Reference queries:

```sql
-- Total hours saved per week (only 'In use')
select coalesce(sum(hours_saved_per_week), 0) as hours
from use_cases where status = 'In use';

-- Use cases per status, including statuses with 0
select s.status, count(u.id) as use_cases
from unnest(array['Idea', 'Testing', 'In use', 'Rejected']) as s(status)
left join use_cases u on u.status = s.status
group by s.status;

-- Hours saved per week by department ('In use' only), every department included
select d.name, coalesce(sum(u.hours_saved_per_week), 0) as hours
from departments d
left join use_cases u on u.department_id = d.id and u.status = 'In use'
group by d.name
order by hours desc, d.name;

-- Use cases per AI tool, all statuses, every tool included
select t.ai_tool, count(u.id) as use_cases
from unnest(array['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']) as t(ai_tool)
left join use_cases u on u.ai_tool = t.ai_tool
group by t.ai_tool
order by use_cases desc, t.ai_tool;
```

For a new kind of number, write its query the same way, and apply the same filter as the card (`status = 'In use'` for hours).

## Step 5: finish

1. Run `npm run build`. It must pass, including the type check.
2. If you changed a rule or the data the dashboard loads, update `CLAUDE.md` ("Manager: Dashboard" notes).
3. Commit on `feature/dashboard` (or the current feature branch), one card per commit, for example `Add dashboard card: total hours saved per week`.
4. Tell the user what the card counts, the SQL you checked it with, and both results.
