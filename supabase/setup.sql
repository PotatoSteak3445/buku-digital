-- Shared quiz bank. Run this in the Supabase SQL Editor after creating the
-- owner's Auth user. Then add that user's UUID to quiz_admins (see setup guide).
create table if not exists public.quiz_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.quiz_bank (
  id smallint primary key check (id = 1),
  questions jsonb not null
    check (jsonb_typeof(questions) = 'array')
    check (jsonb_array_length(questions) between 1 and 100),
  updated_at timestamptz not null default now()
);

alter table public.quiz_admins enable row level security;
alter table public.quiz_bank enable row level security;

-- Public students may read the shared question bank, but cannot write it.
drop policy if exists "Anyone can read quiz bank" on public.quiz_bank;
create policy "Anyone can read quiz bank"
  on public.quiz_bank for select
  to anon, authenticated
  using (true);

-- This security-definer helper checks the private allow-list while bypassing
-- RLS on quiz_admins. The allow-list itself has no client-facing policies.
create or replace function public.is_quiz_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.quiz_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_quiz_admin() from public;
grant execute on function public.is_quiz_admin() to authenticated;

drop policy if exists "Quiz admin can insert bank" on public.quiz_bank;
create policy "Quiz admin can insert bank"
  on public.quiz_bank for insert
  to authenticated
  with check ((select public.is_quiz_admin()));

drop policy if exists "Quiz admin can update bank" on public.quiz_bank;
create policy "Quiz admin can update bank"
  on public.quiz_bank for update
  to authenticated
  using ((select public.is_quiz_admin()))
  with check ((select public.is_quiz_admin()));

grant select on public.quiz_bank to anon, authenticated;
grant insert, update on public.quiz_bank to authenticated;
revoke all on public.quiz_admins from anon, authenticated;

-- This UUID belongs to the owner account created before running this script.
insert into public.quiz_admins (user_id)
values ('f7fabb16-5450-44cc-83a1-be1d5108ddcf')
on conflict do nothing;
