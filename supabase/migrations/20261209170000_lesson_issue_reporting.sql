-- Learner lesson issue reporting with learner-owned visibility and admin triage.
-- This migration is intentionally committed to source control only; it is not applied here.

create table public.lesson_issue_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  lesson_title text not null,
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  issue_type text not null check (issue_type in (
    'incorrect_translation',
    'unclear_explanation',
    'broken_audio',
    'confusing_exercise',
    'other'
  )),
  details text not null check (char_length(btrim(details)) between 15 and 1200),
  context_text text check (context_text is null or char_length(context_text) <= 300),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  admin_response text check (admin_response is null or char_length(admin_response) <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lesson_issue_reports_user_created_idx
  on public.lesson_issue_reports(user_id, created_at desc);
create index lesson_issue_reports_status_created_idx
  on public.lesson_issue_reports(status, created_at desc);

alter table public.lesson_issue_reports enable row level security;

-- A learner may read only their own reports. Admins can read every report.
create policy lesson_issue_reports_select_owner_or_admin
  on public.lesson_issue_reports
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1
      from public.user_roles ur
      where ur.user_id = (select auth.uid())
        and ur.role = 'admin'
    )
  );

-- Learners can submit only for a currently published lesson. A trigger fills the
-- canonical lesson title and language code, so the browser cannot spoof them.
create policy lesson_issue_reports_insert_owner
  on public.lesson_issue_reports
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and lesson_id is not null
    and exists (
      select 1
      from public.lessons l
      where l.id = lesson_issue_reports.lesson_id
        and l.is_published = true
    )
  );

-- Only admins can triage reports or write a learner-visible response.
create policy lesson_issue_reports_update_admin
  on public.lesson_issue_reports
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = (select auth.uid())
        and ur.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = (select auth.uid())
        and ur.role = 'admin'
    )
  );

-- The learner can create a report, but cannot choose its status, timestamp,
-- language/title snapshot, or admin response.
revoke all privileges on public.lesson_issue_reports from anon, authenticated;
grant select on public.lesson_issue_reports to authenticated;
grant insert (user_id, lesson_id, issue_type, details, context_text)
  on public.lesson_issue_reports to authenticated;
grant update (status, admin_response)
  on public.lesson_issue_reports to authenticated;
grant all privileges on public.lesson_issue_reports to service_role;

create or replace function private.prepare_lesson_issue_report()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.lesson_id is null then
    raise exception 'A lesson is required to submit an issue report.' using errcode = '22023';
  end if;

  select l.title, l.language_code
    into new.lesson_title, new.language_code
  from public.lessons l
  where l.id = new.lesson_id
    and l.is_published = true;

  if not found then
    raise exception 'This lesson is no longer available for reporting.' using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function private.touch_lesson_issue_report_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.prepare_lesson_issue_report() from public, anon, authenticated;
revoke all on function private.touch_lesson_issue_report_updated_at() from public, anon, authenticated;

create trigger lesson_issue_reports_prepare
  before insert on public.lesson_issue_reports
  for each row execute function private.prepare_lesson_issue_report();

create trigger lesson_issue_reports_touch_updated_at
  before update on public.lesson_issue_reports
  for each row execute function private.touch_lesson_issue_report_updated_at();
