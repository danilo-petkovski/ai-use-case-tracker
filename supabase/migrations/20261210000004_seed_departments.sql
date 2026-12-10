-- 20261210000004_seed_departments.sql
-- Departments for the sign-up and use-case dropdowns. Safe to run again.

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;
