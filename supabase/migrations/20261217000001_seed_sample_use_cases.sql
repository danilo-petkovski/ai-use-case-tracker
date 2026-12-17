-- 20261217000001_seed_sample_use_cases.sql
-- 13 sample use cases across all 5 departments, with mixed statuses and AI
-- tools, so the manager dashboard shows real numbers.
--
-- BEFORE RUNNING: sign up these 5 sample employees through the app's sign-up
-- page (see CLAUDE.md, "Sample data"). This migration looks them up by email
-- and stops with an error naming any that are missing.
--   Ana Petrović      sample.ana@aitracker.app     Sales
--   Marko Jovanović   sample.marko@aitracker.app   Marketing
--   Elena Nikolić     sample.elena@aitracker.app   Finance
--   Ivan Popović      sample.ivan@aitracker.app    HR
--   Sara Ilić         sample.sara@aitracker.app    IT
--
-- Run in the Supabase SQL editor (as postgres). The protect_use_case_columns
-- trigger trusts that role, so status and manager_comment can be set here as if
-- a manager had already reviewed the use cases.
-- Safe to run again: fixed ids + ON CONFLICT DO NOTHING. Existing data is never touched.

do $$
declare
  v_missing  text;
  v_inserted int;
begin
  -- 1. Every sample author must exist (auth account + profile).
  select string_agg(a.email, ', ' order by a.email)
  into v_missing
  from (values
    ('sample.ana@aitracker.app'),
    ('sample.marko@aitracker.app'),
    ('sample.elena@aitracker.app'),
    ('sample.ivan@aitracker.app'),
    ('sample.sara@aitracker.app')
  ) as a(email)
  where not exists (
    select 1
    from auth.users u
    join public.profiles p on p.id = u.id
    where lower(u.email) = a.email
  );

  if v_missing is not null then
    raise exception 'Sample data not loaded: these sample employees do not exist yet: %. Sign them up through the app''s sign-up page first (see CLAUDE.md, "Sample data"), then run this migration again.', v_missing;
  end if;

  -- 2. Every department must exist (seeded by 20261210000004_seed_departments.sql).
  select string_agg(d.name, ', ' order by d.name)
  into v_missing
  from (values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')) as d(name)
  where not exists (select 1 from public.departments x where x.name = d.name);

  if v_missing is not null then
    raise exception 'Sample data not loaded: these departments are missing: %. Run 20261210000004_seed_departments.sql first.', v_missing;
  end if;

  -- 3. The use cases.
  insert into public.use_cases (
    id, user_id, title, problem, ai_tool, department_id,
    hours_saved_per_week, status, manager_comment, created_at, updated_at
  )
  select
    s.id::uuid,
    u.id,
    s.title,
    s.problem,
    s.ai_tool,
    d.id,
    s.hours,
    s.status,
    s.manager_comment,
    now() - make_interval(days => s.days_ago),
    now() - make_interval(days => s.days_ago)
  from (values
    -- id, author, department, title, problem, AI tool, hours/week, status, manager comment, days ago
    ('5a3b1e00-0000-4000-8000-000000000001', 'sample.ana@aitracker.app', 'Sales',
     'Drafting follow-up emails after demos',
     'After every product demo I wrote a personal follow-up email from scratch. Now I paste my notes and get a tailored draft that I only need to polish.',
     'ChatGPT', 3::numeric, 'In use', 'Great, roll it out to the whole team.'::text, 34),

    ('5a3b1e00-0000-4000-8000-000000000002', 'sample.ana@aitracker.app', 'Sales',
     'Summarising call notes into the CRM',
     'Turning messy call notes into clean CRM entries took a lot of time after each call. The AI produces a structured summary with next steps in seconds.',
     'Claude', 2.5, 'In use', null, 29),

    ('5a3b1e00-0000-4000-8000-000000000003', 'sample.ana@aitracker.app', 'Sales',
     'Researching prospects before calls',
     'Before a first call I spend time reading about the prospect''s company. The AI gives a short briefing on their business and recent news.',
     'Gemini', 1.5, 'Testing', 'Check the facts against LinkedIn for now.', 12),

    ('5a3b1e00-0000-4000-8000-000000000004', 'sample.marko@aitracker.app', 'Marketing',
     'First drafts of blog posts',
     'Getting from a topic to a first draft was the slowest part of writing blog posts. The AI drafts an outline and first version that I then edit in our voice.',
     'Claude', 4, 'In use', null, 31),

    ('5a3b1e00-0000-4000-8000-000000000005', 'sample.marko@aitracker.app', 'Marketing',
     'Variations of social media posts',
     'Each campaign needs several versions of a post for different channels. The AI rewrites one approved post for LinkedIn, Instagram and X.',
     'ChatGPT', 2, 'Testing', null, 9),

    ('5a3b1e00-0000-4000-8000-000000000006', 'sample.marko@aitracker.app', 'Marketing',
     'Generating campaign images',
     'Stock photos rarely fit our campaigns. An image generator could create custom visuals for each campaign in minutes.',
     'Other', 3, 'Rejected', 'Visuals stay with the design team (brand guidelines).', 21),

    ('5a3b1e00-0000-4000-8000-000000000007', 'sample.elena@aitracker.app', 'Finance',
     'Explaining Excel formulas and building reports',
     'Building monthly reports meant searching for the right formulas. Copilot in Excel suggests formulas and builds pivot tables from a plain description.',
     'Copilot', 2, 'In use', null, 26),

    ('5a3b1e00-0000-4000-8000-000000000008', 'sample.elena@aitracker.app', 'Finance',
     'Categorising expense receipts',
     'Sorting expense receipts into accounting categories is repetitive. An AI tool could read the receipts and propose a category for each one.',
     'Other', 1, 'Idea', null, 4),

    ('5a3b1e00-0000-4000-8000-000000000009', 'sample.ivan@aitracker.app', 'HR',
     'Writing job descriptions',
     'Every new opening needed a job description written from scratch. The AI drafts one from the role''s key requirements, following our template.',
     'ChatGPT', 1.5, 'In use', 'Approved. Keep a human check for tone.', 24),

    ('5a3b1e00-0000-4000-8000-000000000010', 'sample.ivan@aitracker.app', 'HR',
     'Answering new-hire policy questions',
     'New hires ask the same questions about leave, benefits and equipment. An assistant trained on our handbook could answer them first.',
     'Claude', 3, 'Idea', null, 2),

    ('5a3b1e00-0000-4000-8000-000000000011', 'sample.sara@aitracker.app', 'IT',
     'Writing PowerShell scripts',
     'Admin tasks like bulk user changes needed custom scripts. Copilot writes and explains PowerShell scripts that I review and test before running.',
     'Copilot', 5, 'In use', null, 33),

    ('5a3b1e00-0000-4000-8000-000000000012', 'sample.sara@aitracker.app', 'IT',
     'Triage of helpdesk tickets',
     'Incoming tickets are sorted and prioritised by hand every morning. The AI suggests a category and priority for each new ticket.',
     'Gemini', 4, 'Testing', null, 7),

    ('5a3b1e00-0000-4000-8000-000000000013', 'sample.sara@aitracker.app', 'IT',
     'Auto-replying to security alerts',
     'Security alerts arrive all day and many are false positives. The AI could reply to and close the obvious ones automatically.',
     'ChatGPT', 2, 'Rejected', 'Too risky without human review.', 16)
  ) as s(id, author_email, department, title, problem, ai_tool, hours, status, manager_comment, days_ago)
  join auth.users u on lower(u.email) = s.author_email
  join public.departments d on d.name = s.department
  on conflict (id) do nothing;

  get diagnostics v_inserted = row_count;
  raise notice 'Sample data: % use case(s) inserted (0 means they were already there).', v_inserted;
end $$;
