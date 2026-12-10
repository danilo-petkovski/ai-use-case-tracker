-- 20261210000003_rls.sql
-- Row Level Security on every table, plus table grants as a second layer.
-- Column rules (status / manager_comment / author) live in the
-- protect_use_case_columns trigger, because RLS works per row, not per column.

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- ---------------------------------------------------------------------------
-- Grants: start from nothing, then give back only what is needed.
-- ---------------------------------------------------------------------------
revoke all on public.departments from anon, authenticated;
revoke all on public.profiles    from anon, authenticated;
revoke all on public.use_cases   from anon, authenticated;

-- anon too: the sign-up page loads the department dropdown before login.
grant select on public.departments to anon, authenticated;
-- No insert/update/delete on profiles: the trigger creates them, and role is
-- set by hand in the dashboard. Users can never change their own role.
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.use_cases to authenticated;

-- ---------------------------------------------------------------------------
-- departments
-- ---------------------------------------------------------------------------
create policy "departments: everyone can read"
  on public.departments for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- profiles (no insert / update / delete policies: always denied)
-- ---------------------------------------------------------------------------
create policy "profiles: read own, managers read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

-- ---------------------------------------------------------------------------
-- use_cases
-- ---------------------------------------------------------------------------
create policy "use_cases: read own, managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: insert own"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- Managers may update any row, but the trigger limits them to status and
-- manager_comment on rows they did not write.
create policy "use_cases: update own, managers update all"
  on public.use_cases for update
  to authenticated
  using      (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

-- Only the author can delete, managers included.
create policy "use_cases: delete own"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));
