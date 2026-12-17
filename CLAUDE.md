# AI Use-Case Tracker

## Project overview

A workplace **AI Use-Case Tracker**. Employees log the ways they use AI tools at work, and a manager reviews them. A dashboard shows how many hours per week AI saves the company, by tool and by department.

This is a class project (AI Implementers Academy). It is graded only on the live Netlify URL: every check in "Acceptance checklist" below must pass there.

## Roles

Stored in `profiles.role`. Every new sign-up becomes `employee`. The `manager` role is set by hand in the Supabase dashboard and can never be chosen or changed by the user.

| Role       | Can do |
| ---------- | ------ |
| `employee` | Sign up, log in, log out. Create use cases. See, edit and delete **only their own** use cases. See the `status` and `manager_comment` on their own use cases, but never change them. |
| `manager`  | Everything an employee can do, plus: see **all** use cases with the author's name, filter by status and department, change `status`, add or edit `manager_comment`, and see the dashboard. |

## Required features

### Authentication
- Sign up (email, password, full name, department) and log in with Supabase Auth. Log out.
- Pages behind login redirect to the login page when the user is not logged in.
- The login page shows the email and password of the **demo manager account**, so the grader can test both roles. They live in `src/lib/demoAccount.ts` (`demo.manager@aitracker.app`); the password is public on purpose and used nowhere else.

Routes: `/login` and `/signup` are public (a logged-in visitor is sent on to the app); every other page sits under `<ProtectedRoute>` and `<Layout>` in `src/App.tsx`. Pages read the session and profile with `useAuth()`. Auth errors are shown through `authErrorMessage()` in `src/lib/authErrors.ts`.

### Employee: My use cases
- List of the logged-in user's own use cases, **newest first**, showing title, AI tool, hours saved per week and status.
- Form to create a use case:
  - Title (required)
  - Problem it solves (required, multi-line text)
  - AI tool used (dropdown: ChatGPT, Claude, Copilot, Gemini, Other)
  - Department (dropdown, loaded from the `departments` table)
  - Hours saved per week (number, 0 or more)
- Edit and delete own use cases.
- New use cases start with status `Idea`.

Implementation notes:
- Routes: `/` (list), `/use-cases/new`, `/use-cases/:id/edit`.
- The list query filters on `user_id = <own id>` explicitly: RLS lets managers read every row, but "My use cases" shows only their own.
- Create and update send only `title`, `problem`, `ai_tool`, `department_id`, `hours_saved_per_week` (type `UseCaseInput`). `status` and `manager_comment` are shown read-only on the edit page and never sent; the database rejects them anyway.
- Dropdown values come from `src/lib/constants.ts`. Adding an AI tool or status means changing both that file and the CHECK constraint (in a new migration).
- Database errors are shown through `dataErrorMessage()` in `src/lib/dataErrors.ts`.

### Manager: Review
- List of all use cases from all employees, with the author's name.
- Filters by status and by department.
- Change status: `Idea`, `Testing`, `In use`, `Rejected`.
- Add or edit a short manager comment.

Implementation notes:
- Route `/review`, wrapped in `<ManagerRoute>`: non-managers are redirected to `/` with a message. The **Review** nav link shows only for managers. Both are UX only; RLS and the trigger protect the data.
- `listAllUseCases()` embeds `author:profiles(full_name)` and `department:departments(name)`. This relies on `use_cases` having exactly one foreign key to each table; adding a second one would make the embed ambiguous.
- Filters are URL search params (`?status=Testing&department=<id>`), so a refresh keeps them. Filtering happens in the query.
- Each `ReviewCard` saves only `status` and `manager_comment` (type `ReviewInput`); an empty comment is saved as `null`. A saved card stays visible even if it no longer matches the filter.
- The comment limit (`MANAGER_COMMENT_MAX_LENGTH` = 500) is enforced in the form only; there is no database limit.

### Manager: Dashboard
- Total hours saved per week, counting **only** use cases with status `In use`.
- Number of use cases per status.
- Hours saved per week by department.
- The most used AI tools.
- Cards or a simple table are enough; charts are optional.

Implementation notes:
- Route `/dashboard`, inside the same `<ManagerRoute>` as `/review`; the **Dashboard** nav link shows only for managers.
- `DashboardPage` loads the data **once** (`listUseCasesForDashboard()` + `listDepartments()`) into `DashboardData`. Cards never query Supabase; they compute from that snapshot, so they always agree.
- Calculations are plain functions in `src/lib/dashboardStats.ts`. Every "hours saved" number goes through `inUse()` (status `'In use'` only) and `sumHours()`, and is displayed with `formatHours()`.
- Card components live in `src/components/dashboard/` and use the `DashboardCard` frame (`title`, `description`, `empty`, `wide`), with `CardNumber` / `CardRows` for content.
- **Add or change a card with the `new-dashboard-card` skill** (`.claude/skills/new-dashboard-card/SKILL.md`). It covers the rules above, empty states, and the SQL to check each number against Supabase.

### Other
- At least 10 sample use cases across at least 3 departments.
- A footer link to the project's GitHub repository: https://github.com/danilo-petkovski/ai-use-case-tracker

### Sample data

`supabase/migrations/20261217000001_seed_sample_use_cases.sql` adds 13 sample use cases across all 5 departments, all 4 statuses and all 5 AI tools. Their authors are 5 sample employees, one per department, who are **signed up through the app's sign-up page** (like every account) before the migration runs:

| Full name | Email | Department |
| --------- | ----- | ---------- |
| Ana Petrović | `sample.ana@aitracker.app` | Sales |
| Marko Jovanović | `sample.marko@aitracker.app` | Marketing |
| Elena Nikolić | `sample.elena@aitracker.app` | Finance |
| Ivan Popović | `sample.ivan@aitracker.app` | HR |
| Sara Ilić | `sample.sara@aitracker.app` | IT |

- The migration looks the authors up by email and stops with an error naming any that are missing. Rebuilding the database therefore needs these 5 sign-ups before this migration.
- It runs in the SQL editor as `postgres`, which `protect_use_case_columns` trusts, so it sets reviewed statuses and manager comments directly.
- Fixed ids + `on conflict (id) do nothing`: safe to run again; existing data is never touched.
- Expected dashboard numbers from the sample data alone: 18 hours/week in use; Idea 2 · Testing 3 · In use 6 · Rejected 2; hours by department Sales 5.5 · IT 5 · Marketing 4 · Finance 2 · HR 1.5; tools ChatGPT 4 · Claude 3 · Copilot 2 · Gemini 2 · Other 2. Any other use cases in the database come on top.

## Tech stack

- **Vite**: build tool and dev server
- **React 19 + TypeScript**: frontend
- **Tailwind CSS v4**: styling, through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`; `src/index.css` imports Tailwind.
- **React Router v7** (`react-router` package, declarative `<BrowserRouter>` mode): routes are defined in `src/App.tsx`.
- **Supabase**: Auth, plus Postgres with Row Level Security (RLS), accessed with `@supabase/supabase-js`
- **Netlify**: hosting, auto-deploys every merge into `main`. SPA routing goes through `public/_redirects` (`/* /index.html 200`).
- Everything runs on free tiers.

## Folder structure

```
.
├── .claude/
│   └── skills/            # Custom skills: .claude/skills/<skill-name>/SKILL.md
│       └── new-dashboard-card/SKILL.md # How to add one dashboard number
├── public/
│   └── _redirects         # Netlify SPA fallback (/* /index.html 200)
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── Layout.tsx         # Header (name, role, Log out) + footer for pages behind login
│   │   ├── ProtectedRoute.tsx # Redirects logged-out visitors to /login
│   │   ├── ManagerRoute.tsx   # Redirects non-managers to / (inside ProtectedRoute)
│   │   ├── ReviewCard.tsx     # One use case on /review with inline status + comment
│   │   ├── AuthShell.tsx      # Layout of the public login / sign-up pages
│   │   ├── Footer.tsx         # GitHub repository link (on every page)
│   │   ├── StatusBadge.tsx    # Coloured badge per status
│   │   ├── ui.tsx             # Shared pieces: Field, ErrorMessage, SuccessMessage, input/button classes
│   │   └── dashboard/         # Dashboard cards; DashboardCard.tsx is the shared frame
│   ├── pages/             # Route-level page components
│   │   ├── LoginPage.tsx, SignUpPage.tsx
│   │   ├── MyUseCasesPage.tsx # / : own use cases, newest first; delete
│   │   ├── UseCaseFormPage.tsx# /use-cases/new and /use-cases/:id/edit
│   │   ├── ReviewPage.tsx     # /review (managers): all use cases, filters, inline review
│   │   └── DashboardPage.tsx  # /dashboard (managers): loads data once, grid of cards
│   ├── lib/               # Shared utilities
│   │   ├── supabase.ts        # The only Supabase client (anon key)
│   │   ├── AuthContext.tsx    # AuthProvider + useAuth(): session, profile, loading, signOut
│   │   ├── authErrors.ts      # Supabase Auth errors → user-friendly messages
│   │   ├── dataErrors.ts      # Database (PostgREST) errors → user-friendly messages
│   │   ├── constants.ts       # AI_TOOLS, STATUSES (spelled as the CHECK constraints), MANAGER_COMMENT_MAX_LENGTH
│   │   ├── useCases.ts        # Every query on use_cases
│   │   ├── useDepartments.ts  # listDepartments() + useDepartments() hook (works logged out)
│   │   ├── dashboardStats.ts  # Dashboard calculations: inUse(), sumHours(), one function per card
│   │   ├── format.ts          # formatHours()
│   │   ├── demoAccount.ts     # Demo manager credentials shown on the login page
│   │   └── types.ts           # Row types matching the database schema
│   ├── App.tsx            # Routes
│   ├── main.tsx
│   ├── index.css          # Tailwind entry (@import "tailwindcss")
│   └── vite-env.d.ts      # Typed import.meta.env (VITE_SUPABASE_*)
├── supabase/
│   ├── migrations/        # ALL SQL: schema, functions, triggers, RLS policies, seed data
│   └── tests/
│       └── rls_checks.sql # Security checks, run in the SQL editor (rolls back, not a migration)
├── .env.example           # Variable names only, no values (copy to .env)
├── CLAUDE.md
├── index.html
├── package.json
└── vite.config.ts
```

## Local development

```bash
npm install          # install dependencies
cp .env.example .env # then fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev          # start the Vite dev server
npm run build        # type-check (tsc -b) and build for production into dist/
npm run preview      # serve the production build locally
```

Environment variables (frontend; only `VITE_`-prefixed variables reach the client):

| Variable                 | Purpose                                   |
| ------------------------ | ----------------------------------------- |
| `VITE_SUPABASE_URL`      | Supabase project URL                      |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (publishable) API key       |

`.env` is git-ignored. `.env.example` lists the variable names with **no values**. The same two variables are set in the Netlify site settings.

## Database schema

Use these table and column names exactly (the whole class uses them). Extra columns may be added, but never rename these.

### `departments`
| Column | Type | Notes |
| ------ | ---- | ----- |
| `id`   | uuid | Primary key |
| `name` | text | For example Sales, Marketing, Finance, HR, IT |

### `profiles`
| Column          | Type        | Notes |
| --------------- | ----------- | ----- |
| `id`            | uuid        | Primary key, references `auth.users(id)` |
| `full_name`     | text        | Entered at sign-up. Required (not null, not empty) |
| `department_id` | uuid        | References `departments(id)`. Null only if the sign-up metadata had no valid department |
| `role`          | text        | `'employee'` or `'manager'`, default `'employee'` |
| `created_at`    | timestamptz | Default `now()` |

A profile row is created automatically by the `on_auth_user_created` trigger (function `handle_new_user()`) on `auth.users` insert, using `full_name` and `department_id` from the sign-up metadata (`supabase.auth.signUp({ email, password, options: { data: { full_name, department_id } } })`). The trigger always sets `role = 'employee'`, whatever the metadata says. A missing or blank `full_name` makes the sign-up fail (there is no fallback to the email), so the manager always sees a real author name. The frontend must validate `full_name` too, for a friendly message. Because of this, every account, the demo manager included, is created through the app's sign-up page, never with the dashboard's "Add user" (it sends no metadata).

### `use_cases`
| Column                 | Type        | Notes |
| ---------------------- | ----------- | ----- |
| `id`                   | uuid        | Primary key |
| `user_id`              | uuid        | References `profiles(id)`, the author. Default `auth.uid()`; can never change |
| `title`                | text        | Required (not null, not empty) |
| `problem`              | text        | Required (not null, not empty) |
| `ai_tool`              | text        | One of `ChatGPT`, `Claude`, `Copilot`, `Gemini`, `Other` |
| `department_id`        | uuid        | References `departments(id)`. Required |
| `hours_saved_per_week` | numeric     | `>= 0` |
| `status`               | text        | One of `Idea`, `Testing`, `In use`, `Rejected`, default `Idea` |
| `manager_comment`      | text        | Optional, written only by a manager |
| `created_at`           | timestamptz | Default `now()` |
| `updated_at`           | timestamptz | Set to `now()` on every update (trigger) |

Allowed values are enforced with `CHECK` constraints in the database. The frontend dropdowns use exactly the same values and spelling (note the space in `In use`).

## Security rules (enforced in Postgres)

- RLS is enabled on **every** table.
- `departments`: everyone can read, **including anonymous visitors**, because the sign-up page loads the department dropdown before login. Department names are not sensitive.
- `profiles`: users can read their own profile; managers can read all profiles (needed for author names). There are no insert, update or delete policies or grants, so nobody can change a profile through the API, and users can never change their own `role`.
- `use_cases`:
  - Employees can select, insert, update and delete **only rows where `user_id = auth.uid()`**.
  - On insert, `user_id` must equal `auth.uid()`, and `status` is forced to `Idea` and `manager_comment` to null.
  - Employees can **not** change `status` or `manager_comment`, even on their own rows.
  - Managers can select all rows and update `status` and `manager_comment`. On other users' rows they can change **only** those two columns.
  - Only the author can delete a use case (managers included).
  - Nobody can change `user_id` or `created_at`.
- Role checks use the `security definer` helper function `is_manager()` to avoid RLS recursion on `profiles`.
- Table grants are a second layer: `anon` can only select `departments`; `authenticated` can select `departments` and `profiles`, and select/insert/update/delete `use_cases`.

### Column protection (decision: trigger)

RLS works per row, not per column, and a policy cannot compare the new value with the old one. The column rules above are enforced by the `BEFORE INSERT OR UPDATE` trigger `use_cases_10_protect_columns` (function `protect_use_case_columns()`):
- **Insert:** forces `status = 'Idea'`, `manager_comment = null`, `created_at`/`updated_at = now()`.
- **Update:** raises an error (SQLSTATE `42501`, HTTP 403 through the API) when `user_id` or `created_at` changes, when a non-manager changes `status` or `manager_comment`, or when a manager changes any other column on someone else's row. It raises an error instead of silently keeping the old value, so the frontend can show the failure.
- It applies only to API requests (roles `anon`/`authenticated`). The SQL editor (`postgres`) and `service_role` are trusted, so seed data can set any status.
- Options considered and rejected: column privileges (`REVOKE UPDATE (status, …)`: employees and managers share the `authenticated` role, so managers would need an RPC anyway); writes only through RPC functions (more code, no plain table updates); a self-lookup in the RLS `WITH CHECK` (fragile, race-prone).

Triggers on the same event fire in name order, which is why they are numbered (`use_cases_10_…`, `use_cases_20_set_updated_at`).

### Testing the rules

Every rule must be tested: log in as an employee and try to read another employee's use case and to change your own status. Both must fail.

- **In the database:** after running the migrations, run `supabase/tests/rls_checks.sql` in the Supabase SQL editor. It creates test users inside a transaction, checks every rule as an employee, a manager and an anonymous visitor, and rolls back. Any failure raises an error starting with `FAIL:`. Add a check there whenever a rule changes.
- **In the app:** repeat the two checks above through the UI on the live URL.

## Strict rules

1. **Keep this file current.** Update `CLAUDE.md` in the same change whenever the project structure, database schema, or conventions change.
2. **Never expose `SUPABASE_SERVICE_ROLE_KEY`.** It must never appear in frontend code, in git (including `.env` files), or in Netlify environment variables. The frontend uses only `VITE_SUPABASE_ANON_KEY`.
3. **Enforce security in the database, not the frontend.** Every role check and column protection lives in Postgres (RLS policies, triggers, functions). Hiding a button is UX, never protection.
4. **All SQL lives in `supabase/migrations/`.** Schema, functions, triggers, RLS policies and seed data are migration files there, so the database can be rebuilt from the code. Never make ad-hoc, untracked changes in the Supabase dashboard. The only manual dashboard step is setting the demo manager's role.
5. **Use feature branches and PRs.** `main` must always be deployable. Never commit features directly to `main`. Work on branches such as `feature/auth`, `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`, and merge into `main` through pull requests on GitHub.
6. **Commit often**, with messages that say what changed.
7. **Plan before risky changes.** For the schema, RLS policies and triggers, present the plan first and write the migration only after it is approved.
8. **Custom skills** go in `.claude/skills/<skill-name>/SKILL.md` and are committed to the repository. At least one skill (for example `new-dashboard-card` or `add-ai-tool`) is written and used while building the project.

## Hosting setup (manual, outside the code)

- **Netlify:** site connected to the GitHub repo, auto-deploy on merge into `main`; `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set as environment variables.
- **Supabase Auth:** email confirmation turned **off**; Site URL set to the Netlify URL.
- Free Supabase projects pause after about a week without activity: keep the project active until grading.

## Acceptance checklist

Run in a private browser window on the live Netlify URL before submitting:

- [ ] The URL opens over https and the login page loads without errors
- [ ] A new user can sign up, log in and log out
- [ ] As an employee, a new use case can be created and appears in My use cases with status Idea
- [ ] The employee can edit and delete their own use case
- [ ] The employee does not see use cases created by other users
- [ ] The demo manager can log in and sees all use cases, including the grader's
- [ ] The manager can filter by status and department, change a status and add a comment
- [ ] Back in the employee account, the new status and comment are visible
- [ ] The dashboard shows numbers that match the data
- [ ] Refreshing any page does not return a 404
- [ ] The footer links to the GitHub repository

## Order of work

1. Supabase project created, email confirmation off
2. GitHub repo + this CLAUDE.md
3. Schema and RLS plan → migration in `supabase/migrations/` → run each file in the Supabase SQL editor, in file-name order → run `supabase/tests/rls_checks.sql`
4. `feature/auth`: sign-up, login, logout → PR → deploy to Netlify right away
5. `feature/use-case-form`: My use cases with create, edit, delete
6. Create the demo manager account through the app's sign-up page, then set its role to `manager` in the Supabase dashboard
7. `feature/manager-review`: review list, filters, status change, comment
8. Write the custom skill, then use it on `feature/dashboard`
9. Sample data (10+ use cases, 3+ departments) and the footer link: sign up the 5 sample employees ("Sample data" above), then run `20261217000001_seed_sample_use_cases.sql` in the SQL editor
10. Run the acceptance checklist, fix what fails, submit the Netlify URL
