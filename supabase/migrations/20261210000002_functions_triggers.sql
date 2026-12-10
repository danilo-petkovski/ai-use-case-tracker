-- 20261210000002_functions_triggers.sql
-- Role helper, profile creation on sign-up, updated_at, and column protection
-- for use_cases (status and manager_comment are manager-only).

-- ---------------------------------------------------------------------------
-- is_manager(): true when the current user's profile has role = 'manager'.
-- security definer so it can read profiles without going through the profiles
-- RLS policies (which themselves call is_manager(): that would recurse).
-- ---------------------------------------------------------------------------
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public, anon;
grant execute on function public.is_manager() to authenticated;

-- ---------------------------------------------------------------------------
-- handle_new_user(): creates the profile when a user signs up.
-- Reads full_name and department_id from the sign-up metadata
-- (supabase.auth.signUp({ options: { data: { full_name, department_id } } })).
-- role is ALWAYS 'employee': the metadata is never trusted for it.
-- A missing or blank full_name makes the sign-up fail (no fallback to email).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name     text := trim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  v_department    text := new.raw_user_meta_data ->> 'department_id';
  v_department_id uuid;
begin
  if v_full_name = '' then
    raise exception 'full_name is required to sign up'
      using errcode = '23514';  -- check_violation
  end if;

  -- Keep department_id only if it is a valid uuid of an existing department,
  -- so a tampered value can neither break sign-up nor point anywhere odd.
  if v_department ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select d.id into v_department_id
    from public.departments d
    where d.id = v_department::uuid;
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (new.id, v_full_name, v_department_id, 'employee');

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- protect_use_case_columns(): column-level rules RLS cannot express.
--   INSERT: status forced to 'Idea', manager_comment to null, timestamps to now().
--   UPDATE: user_id and created_at can never change.
--           Non-managers can not change status or manager_comment (raises 42501).
--           Managers editing someone else's row can change ONLY status and
--           manager_comment (raises 42501 otherwise).
-- Applies only to API requests (roles anon / authenticated). The SQL editor
-- (postgres) and service_role are trusted, so seed data can set any status.
-- Not security definer: current_user must stay the caller's role.
-- ---------------------------------------------------------------------------
create or replace function public.protect_use_case_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status          := 'Idea';
    new.manager_comment := null;
    new.created_at      := now();
    new.updated_at      := now();
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'The author of a use case cannot be changed'
      using errcode = '42501';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'created_at cannot be changed'
      using errcode = '42501';
  end if;

  if not public.is_manager() then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change status or manager_comment'
        using errcode = '42501';
    end if;
  elsif old.user_id is distinct from auth.uid() then
    -- Manager reviewing another user's use case: compare every column except
    -- the two review columns and updated_at (new columns are covered automatically).
    if (to_jsonb(new) - 'status' - 'manager_comment' - 'updated_at')
       is distinct from
       (to_jsonb(old) - 'status' - 'manager_comment' - 'updated_at') then
      raise exception 'Managers can only change status and manager_comment on other users'' use cases'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

-- Triggers on the same event fire in name order: protect first, then updated_at.
create trigger use_cases_10_protect_columns
  before insert or update on public.use_cases
  for each row execute function public.protect_use_case_columns();

-- ---------------------------------------------------------------------------
-- set_updated_at(): updated_at = now() on every update.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger use_cases_20_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();
