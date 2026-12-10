-- 20261210000001_schema.sql
-- Tables, constraints and indexes for the AI Use-Case Tracker.
-- Column names follow CLAUDE.md exactly (shared by the whole class): never rename them.

-- ---------------------------------------------------------------------------
-- departments
-- ---------------------------------------------------------------------------
create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null,
  constraint departments_name_unique    unique (name),
  constraint departments_name_not_blank check (length(trim(name)) > 0)
);

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, created by the on_auth_user_created trigger
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null,
  -- Null only if the sign-up metadata had no valid department.
  department_id uuid references public.departments (id),
  role          text not null default 'employee',
  created_at    timestamptz not null default now(),
  -- The manager review list must always show a real author name.
  constraint profiles_full_name_not_blank check (length(trim(full_name)) > 0),
  constraint profiles_role_valid          check (role in ('employee', 'manager'))
);

-- ---------------------------------------------------------------------------
-- use_cases
-- ---------------------------------------------------------------------------
create table public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  -- Defaults to the caller, so the frontend may omit it. RLS still checks it.
  user_id              uuid not null default auth.uid()
                         references public.profiles (id) on delete cascade,
  title                text not null,
  problem              text not null,
  ai_tool              text not null,
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0,
  status               text not null default 'Idea',
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint use_cases_title_not_blank   check (length(trim(title)) > 0),
  constraint use_cases_problem_not_blank check (length(trim(problem)) > 0),
  constraint use_cases_ai_tool_valid     check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  constraint use_cases_hours_non_negative check (hours_saved_per_week >= 0),
  -- Note the space in 'In use'. The frontend dropdowns use exactly these values.
  constraint use_cases_status_valid      check (status in ('Idea', 'Testing', 'In use', 'Rejected'))
);

create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_status_idx        on public.use_cases (status);
create index use_cases_department_id_idx on public.use_cases (department_id);
create index use_cases_created_at_idx    on public.use_cases (created_at desc);
