-- supabase/tests/rls_checks.sql
-- Security checks for the RLS policies and triggers. NOT a migration.
--
-- How to run: paste the whole file into the Supabase SQL editor and run it,
-- after all migrations in supabase/migrations/ have been applied.
-- It runs in one transaction and ends with ROLLBACK, so it leaves no data behind.
-- Success: no error. (The editor may show the row 'ALL RLS CHECKS PASSED', or
-- just 'Success. No rows returned' because the last statement is ROLLBACK.)
-- Failure: the editor shows an error starting with 'FAIL:' (or an unexpected error).
--
-- Test users (created and rolled back inside the transaction):
--   ...a1  Alice, employee (her sign-up metadata tries role = 'manager')
--   ...b2  Bob,   employee
--   ...c3  Carol, manager

begin;

-- ---------------------------------------------------------------------------
-- Setup (as postgres)
-- ---------------------------------------------------------------------------
insert into auth.users (id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated', 'rls-test-alice@example.test',
   jsonb_build_object('full_name', 'Alice Test', 'role', 'manager',
                      'department_id', (select id::text from public.departments where name = 'Sales'))),
  ('00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated', 'rls-test-bob@example.test',
   jsonb_build_object('full_name', 'Bob Test', 'department_id', 'not-a-uuid')),
  ('00000000-0000-0000-0000-0000000000c3', 'authenticated', 'authenticated', 'rls-test-carol@example.test',
   jsonb_build_object('full_name', 'Carol Manager',
                      'department_id', (select id::text from public.departments where name = 'IT')));

-- The one manual step in real life: promote the manager.
update public.profiles set role = 'manager' where id = '00000000-0000-0000-0000-0000000000c3';

insert into public.use_cases (id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week)
values
  ('00000000-0000-0000-0000-00000000aaa1', '00000000-0000-0000-0000-0000000000a1',
   'Alice case', 'Alice problem', 'Claude', (select id from public.departments where name = 'Sales'), 2),
  ('00000000-0000-0000-0000-00000000bbb2', '00000000-0000-0000-0000-0000000000b2',
   'Bob case', 'Bob problem', 'ChatGPT', (select id from public.departments where name = 'HR'), 3);

-- Sign-up trigger checks
do $$
begin
  if (select role from public.profiles where id = '00000000-0000-0000-0000-0000000000a1') <> 'employee' then
    raise exception 'FAIL: sign-up metadata role=manager was trusted';
  end if;
  if (select department_id from public.profiles where id = '00000000-0000-0000-0000-0000000000b2') is not null then
    raise exception 'FAIL: invalid department_id in metadata was not discarded';
  end if;

  begin
    insert into auth.users (id, aud, role, email, raw_user_meta_data)
    values ('00000000-0000-0000-0000-0000000000d4', 'authenticated', 'authenticated',
            'rls-test-noname@example.test', jsonb_build_object('full_name', '   '));
    raise exception 'FAIL: sign-up with a blank full_name succeeded';
  exception when check_violation then null;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- As Alice (employee)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

do $$
declare
  n int;
  r public.use_cases;
begin
  -- Reads
  if (select count(*) from public.use_cases where user_id = '00000000-0000-0000-0000-0000000000b2') <> 0 then
    raise exception 'FAIL: employee can read another employee''s use case';
  end if;
  if (select count(*) from public.use_cases where id = '00000000-0000-0000-0000-00000000aaa1') <> 1 then
    raise exception 'FAIL: employee cannot read own use case';
  end if;
  if (select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000b2') <> 0 then
    raise exception 'FAIL: employee can read another user''s profile';
  end if;

  -- Change own status: must fail
  begin
    update public.use_cases set status = 'In use' where id = '00000000-0000-0000-0000-00000000aaa1';
    raise exception 'FAIL: employee changed own status';
  exception when insufficient_privilege then null;
  end;

  -- Change own manager_comment: must fail
  begin
    update public.use_cases set manager_comment = 'Approved by me' where id = '00000000-0000-0000-0000-00000000aaa1';
    raise exception 'FAIL: employee changed own manager_comment';
  exception when insufficient_privilege then null;
  end;

  -- Give own use case to Bob: must fail
  begin
    update public.use_cases set user_id = '00000000-0000-0000-0000-0000000000b2'
    where id = '00000000-0000-0000-0000-00000000aaa1';
    raise exception 'FAIL: employee changed the author of a use case';
  exception when insufficient_privilege then null;
  end;

  -- Edit own title: must work
  update public.use_cases set title = 'Alice case (edited)' where id = '00000000-0000-0000-0000-00000000aaa1';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'FAIL: employee cannot edit own use case';
  end if;

  -- Update / delete Bob's use case: RLS hides the row, so 0 rows are affected
  update public.use_cases set title = 'hacked' where id = '00000000-0000-0000-0000-00000000bbb2';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FAIL: employee updated another employee''s use case';
  end if;
  delete from public.use_cases where id = '00000000-0000-0000-0000-00000000bbb2';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FAIL: employee deleted another employee''s use case';
  end if;

  -- Insert with status / comment: forced to Idea / null
  insert into public.use_cases (title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment)
  values ('Alice new', 'Problem', 'Gemini', (select id from public.departments where name = 'Sales'), 1, 'In use', 'self-approved')
  returning * into r;
  if r.status <> 'Idea' or r.manager_comment is not null then
    raise exception 'FAIL: insert did not force status=Idea and manager_comment=null';
  end if;
  if r.user_id <> '00000000-0000-0000-0000-0000000000a1' then
    raise exception 'FAIL: user_id did not default to the caller';
  end if;

  -- Insert as Bob: must fail
  begin
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id)
    values ('00000000-0000-0000-0000-0000000000b2', 'Fake', 'Fake', 'Other',
            (select id from public.departments where name = 'Sales'));
    raise exception 'FAIL: employee inserted a use case for another user';
  exception when insufficient_privilege then null;
  end;

  -- Promote self: must fail
  begin
    update public.profiles set role = 'manager' where id = '00000000-0000-0000-0000-0000000000a1';
    raise exception 'FAIL: employee changed own role';
  exception when insufficient_privilege then null;
  end;

  -- Delete own use case: must work
  delete from public.use_cases where id = r.id;
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'FAIL: employee cannot delete own use case';
  end if;
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- As Carol (manager)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);

do $$
declare
  n int;
begin
  if (select count(*) from public.use_cases
      where id in ('00000000-0000-0000-0000-00000000aaa1', '00000000-0000-0000-0000-00000000bbb2')) <> 2 then
    raise exception 'FAIL: manager cannot read all use cases';
  end if;
  if (select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000b2') is distinct from 'Bob Test' then
    raise exception 'FAIL: manager cannot read author names';
  end if;

  -- Review Bob's use case: must work
  update public.use_cases set status = 'In use', manager_comment = 'Great, roll it out'
  where id = '00000000-0000-0000-0000-00000000bbb2';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'FAIL: manager cannot change status and comment';
  end if;

  -- Rewrite Bob's title: must fail
  begin
    update public.use_cases set title = 'Manager rewrite' where id = '00000000-0000-0000-0000-00000000bbb2';
    raise exception 'FAIL: manager changed another user''s title';
  exception when insufficient_privilege then null;
  end;

  -- Delete Bob's use case: 0 rows (only owners delete)
  delete from public.use_cases where id = '00000000-0000-0000-0000-00000000bbb2';
  get diagnostics n = row_count;
  if n <> 0 then
    raise exception 'FAIL: manager deleted another user''s use case';
  end if;

  -- Change own role / Bob's role through the API: must fail
  begin
    update public.profiles set role = 'manager' where id = '00000000-0000-0000-0000-0000000000b2';
    raise exception 'FAIL: manager changed a role through the API';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- As Bob (employee): sees the manager's review on his own use case
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);

do $$
begin
  if not exists (select 1 from public.use_cases
                 where id = '00000000-0000-0000-0000-00000000bbb2'
                   and status = 'In use' and manager_comment = 'Great, roll it out'
                   and title = 'Bob case') then
    raise exception 'FAIL: employee does not see the manager''s status and comment (or title was changed)';
  end if;
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- As anon (not logged in)
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
begin
  if (select count(*) from public.departments) = 0 then
    raise exception 'FAIL: anon cannot read departments (sign-up dropdown)';
  end if;

  begin
    perform 1 from public.use_cases;
    raise exception 'FAIL: anon can query use_cases';
  exception when insufficient_privilege then null;
  end;

  begin
    perform 1 from public.profiles;
    raise exception 'FAIL: anon can query profiles';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

select 'ALL RLS CHECKS PASSED' as result;

rollback;
