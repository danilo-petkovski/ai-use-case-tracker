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
- The login page shows the email and password of the **demo manager account**, so the grader can test both roles.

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

### Manager: Review
- List of all use cases from all employees, with the author's name.
- Filters by status and by department.
- Change status: `Idea`, `Testing`, `In use`, `Rejected`.
- Add or edit a short manager comment.

### Manager: Dashboard
- Total hours saved per week, counting **only** use cases with status `In use`.
- Number of use cases per status.
- Hours saved per week by department.
- The most used AI tools.
- Cards or a simple table are enough; charts are optional.

### Other
- At least 10 sample use cases across at least 3 departments.
- A footer link to the project's GitHub repository: https://github.com/danilo-petkovski/ai-use-case-tracker

## Tech stack

- **Vite**: build tool and dev server
- **React 19 + TypeScript**: frontend
- **Tailwind CSS v4**: styling, through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`; `src/index.css` imports Tailwind.
- **Supabase**: Auth, plus Postgres with Row Level Security (RLS), accessed with `@supabase/supabase-js`
- **Netlify**: hosting, auto-deploys every merge into `main`. SPA routing goes through `public/_redirects` (`/* /index.html 200`).
- Everything runs on free tiers.

## Folder structure

```
.
├── .claude/
│   └── skills/            # Custom skills: .claude/skills/<skill-name>/SKILL.md
├── public/
│   └── _redirects         # Netlify SPA fallback (/* /index.html 200)
├── src/
│   ├── components/        # Reusable UI components
│   ├── pages/             # Route-level page components
│   ├── lib/               # Shared utilities (Supabase client goes here)
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css          # Tailwind entry (@import "tailwindcss")
│   └── vite-env.d.ts      # Typed import.meta.env (VITE_SUPABASE_*)
├── supabase/
│   └── migrations/        # ALL SQL: schema, functions, triggers, RLS policies, seed data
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
| `full_name`     | text        | Entered at sign-up |
| `department_id` | uuid        | References `departments(id)` |
| `role`          | text        | `'employee'` or `'manager'`, default `'employee'` |
| `created_at`    | timestamptz | Default `now()` |

A profile row is created automatically by a trigger on `auth.users` insert, using `full_name` and `department_id` from the sign-up metadata. The trigger always sets `role = 'employee'`, whatever the metadata says.

### `use_cases`
| Column                 | Type        | Notes |
| ---------------------- | ----------- | ----- |
| `id`                   | uuid        | Primary key |
| `user_id`              | uuid        | References `profiles(id)`, the author |
| `title`                | text        | Required (not null, not empty) |
| `problem`              | text        | Required (not null, not empty) |
| `ai_tool`              | text        | One of `ChatGPT`, `Claude`, `Copilot`, `Gemini`, `Other` |
| `department_id`        | uuid        | References `departments(id)` |
| `hours_saved_per_week` | numeric     | `>= 0` |
| `status`               | text        | One of `Idea`, `Testing`, `In use`, `Rejected`, default `Idea` |
| `manager_comment`      | text        | Optional, written only by a manager |
| `created_at`           | timestamptz | Default `now()` |
| `updated_at`           | timestamptz | Set to `now()` on every update (trigger) |

Allowed values are enforced with `CHECK` constraints in the database. The frontend dropdowns use exactly the same values and spelling (note the space in `In use`).

## Security rules (enforced in Postgres)

- RLS is enabled on **every** table.
- `departments`: every logged-in user can read.
- `profiles`: users can read their own profile; managers can read all profiles (needed for author names). Users can never change their own `role`.
- `use_cases`:
  - Employees can select, insert, update and delete **only rows where `user_id = auth.uid()`**.
  - On insert, `user_id` must equal `auth.uid()`, and `status` is forced to `Idea` and `manager_comment` to null.
  - Employees can **not** change `status` or `manager_comment`, even on their own rows. RLS works per row, not per column, so this is enforced with a trigger or a database function. Explain the options before writing one.
  - Managers can select all rows and update `status` and `manager_comment`.
- Role checks use a `security definer` helper function (for example `is_manager()`) to avoid RLS recursion on `profiles`.

Every rule must be tested: log in as an employee and try to read another employee's use case and to change your own status. Both must fail.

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
3. Schema and RLS plan → migration in `supabase/migrations/` → run in the Supabase SQL editor
4. `feature/auth`: sign-up, login, logout → PR → deploy to Netlify right away
5. `feature/use-case-form`: My use cases with create, edit, delete
6. Create the demo manager account and set its role in the Supabase dashboard
7. `feature/manager-review`: review list, filters, status change, comment
8. Write the custom skill, then use it on `feature/dashboard`
9. Sample data (10+ use cases, 3+ departments) and the footer link
10. Run the acceptance checklist, fix what fails, submit the Netlify URL
