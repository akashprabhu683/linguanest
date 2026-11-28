-- Phase 16: server-verified, per-language gamification.
create table public.gamification_settings (
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  daily_goal_xp integer not null default 30 check (daily_goal_xp between 10 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, language_code)
);

create table public.gamification_xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  source_type text not null check (source_type in ('exercise','lesson','vocabulary')),
  source_id uuid not null,
  event_date date not null default (timezone('Asia/Kolkata', now()))::date,
  xp integer not null check (xp > 0),
  created_at timestamptz not null default now()
);
create unique index gamification_xp_events_once_idx
  on public.gamification_xp_events(user_id, language_code, source_type, source_id)
  where source_type in ('exercise','lesson');
create unique index gamification_xp_events_vocabulary_daily_idx
  on public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date)
  where source_type = 'vocabulary';
create index gamification_xp_events_user_day_idx on public.gamification_xp_events(user_id, language_code, event_date desc);
create index gamification_xp_events_user_created_idx on public.gamification_xp_events(user_id, language_code, created_at desc);

alter table public.gamification_settings enable row level security;
alter table public.gamification_xp_events enable row level security;
revoke all on public.gamification_settings, public.gamification_xp_events from anon, authenticated;
grant select on public.gamification_settings, public.gamification_xp_events to authenticated;
create policy gamification_settings_read_own on public.gamification_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy gamification_xp_events_read_own on public.gamification_xp_events
  for select to authenticated using ((select auth.uid()) = user_id);

-- Internal reward writer. It is only called by the authenticated learning RPCs below.
create or replace function private.award_learning_xp(
  p_user_id uuid, p_language_code text, p_source_type text, p_source_id uuid,
  p_xp integer, p_event_date date default (timezone('Asia/Kolkata', now()))::date
) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if p_user_id is null or p_xp <= 0 or p_source_type not in ('exercise','lesson','vocabulary') then
    raise exception 'Invalid reward event' using errcode = '22023';
  end if;
  insert into public.gamification_settings(user_id, language_code)
  values (p_user_id, p_language_code) on conflict do nothing;
  if p_source_type = 'vocabulary' then
    insert into public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date, xp)
    values (p_user_id, p_language_code, p_source_type, p_source_id, p_event_date, p_xp)
    on conflict (user_id, language_code, source_type, source_id, event_date)
      where source_type = 'vocabulary' do nothing;
  else
    insert into public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date, xp)
    values (p_user_id, p_language_code, p_source_type, p_source_id, p_event_date, p_xp)
    on conflict (user_id, language_code, source_type, source_id)
      where source_type in ('exercise','lesson') do nothing;
  end if;
  return found;
end;
$$;
revoke all on function private.award_learning_xp(uuid,text,text,uuid,integer,date) from public, anon, authenticated;

-- Award exercise XP once per exercise, only on a correct answer.
create or replace function public.submit_lesson_exercise(p_exercise_id uuid, p_answer jsonb)
returns table(is_correct boolean, explanation text, completed_exercises integer, total_exercises integer, lesson_completed boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_lesson_id uuid;
  v_language_code text;
  v_exercise_type text;
  v_expected jsonb;
  v_explanation text;
  v_is_correct boolean;
  v_completed integer;
  v_total integer;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select e.lesson_id,l.language_code,e.exercise_type,a.expected_answer,a.explanation
  into v_lesson_id,v_language_code,v_exercise_type,v_expected,v_explanation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id=e.id
  where e.id=p_exercise_id and l.is_published=true;
  if not found then raise exception 'Exercise is unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.user_languages ul where ul.user_id=v_user_id and ul.language_code=v_language_code and ul.is_active=true) then
    raise exception 'Select this lesson language before submitting an answer' using errcode='42501';
  end if;

  if v_exercise_type in ('matching','sentence_order') then
    begin
      v_is_correct := (v_expected #>> '{}')::jsonb = p_answer;
    exception when others then
      raise exception 'The saved structured answer is invalid. Ask an administrator to review this exercise.' using errcode='22023';
    end;
  elsif jsonb_typeof(v_expected)='string' then
    v_is_correct := lower(btrim(v_expected #>> '{}'))=lower(btrim(coalesce(p_answer #>> '{}','')));
  else
    v_is_correct := v_expected=p_answer;
  end if;

  insert into public.lesson_attempts(user_id,exercise_id,submitted_answer,is_correct)
  values(v_user_id,p_exercise_id,coalesce(p_answer,'null'::jsonb),v_is_correct);

  if v_is_correct then
    perform private.award_learning_xp(v_user_id,v_language_code,'exercise',p_exercise_id,10);
  end if;

  select count(*) into v_total from public.lesson_exercises e where e.lesson_id=v_lesson_id;
  select count(distinct a.exercise_id)::integer into v_completed
  from public.lesson_attempts a join public.lesson_exercises e on e.id=a.exercise_id
  where a.user_id=v_user_id and a.is_correct=true and e.lesson_id=v_lesson_id;
  insert into public.lesson_progress(user_id,lesson_id,status,attempt_count,correct_exercises,completed_at,last_accessed_at)
  values(v_user_id,v_lesson_id,case when v_completed>=v_total then 'completed' else 'in_progress' end,1,v_completed,
    case when v_completed>=v_total then now() else null end,now())
  on conflict(user_id,lesson_id) do update set
    attempt_count=public.lesson_progress.attempt_count+1,
    correct_exercises=v_completed,
    status=case when v_completed>=v_total then 'completed' else 'in_progress' end,
    completed_at=case when v_completed>=v_total then coalesce(public.lesson_progress.completed_at,now()) else null end,
    last_accessed_at=now();

  if v_completed >= v_total then
    perform private.award_learning_xp(v_user_id,v_language_code,'lesson',v_lesson_id,25);
  end if;
  return query select v_is_correct,v_explanation,v_completed,v_total,(v_completed>=v_total);
end;
$$;
revoke all on function public.submit_lesson_exercise(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.submit_lesson_exercise(uuid,jsonb) to authenticated;

-- Vocabulary review XP is limited to one reward per vocabulary item per UTC day.
create or replace function public.review_vocabulary_item(p_vocabulary_item_id uuid, p_mark_known boolean)
returns public.vocabulary_progress
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_progress public.vocabulary_progress;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select vi.language_code into v_language_code
  from public.vocabulary_items vi
  where vi.id = p_vocabulary_item_id and vi.is_published = true;
  if not found then raise exception 'Vocabulary item is unavailable' using errcode='22023'; end if;
  if not exists (
    select 1 from public.user_languages ul
    where ul.user_id = v_user_id and ul.language_code = v_language_code and ul.is_active = true
  ) then raise exception 'Select this vocabulary language before reviewing' using errcode='42501'; end if;

  insert into public.vocabulary_progress(user_id, vocabulary_item_id, status, review_count, known_count, last_reviewed_at, updated_at)
  values(v_user_id, p_vocabulary_item_id, case when p_mark_known then 'known' else 'learning' end, 1,
    case when p_mark_known then 1 else 0 end, now(), now())
  on conflict(user_id, vocabulary_item_id) do update set
    status = case when p_mark_known then 'known' else 'learning' end,
    review_count = public.vocabulary_progress.review_count + 1,
    known_count = public.vocabulary_progress.known_count + case when p_mark_known then 1 else 0 end,
    last_reviewed_at = now(),
    updated_at = now()
  returning * into v_progress;

  perform private.award_learning_xp(v_user_id,v_language_code,'vocabulary',p_vocabulary_item_id,2);
  return v_progress;
end;
$$;
revoke all on function public.review_vocabulary_item(uuid,boolean) from public, anon, authenticated;
grant execute on function public.review_vocabulary_item(uuid,boolean) to authenticated;

-- Read-only summary: all totals are scoped to the caller and requested active language.
create or replace function public.get_gamification_summary(p_language_code text)
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_total_xp integer;
  v_today_xp integer;
  v_goal integer;
  v_streak integer;
  v_level integer;
  v_progress integer;
  v_next_level_xp integer;
  v_achievements jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if not exists(select 1 from public.user_languages ul where ul.user_id=v_user_id and ul.language_code=p_language_code and ul.is_active=true) then
    raise exception 'Select this language before viewing rewards' using errcode='42501';
  end if;
  select coalesce(sum(xp),0)::integer into v_total_xp
  from public.gamification_xp_events where user_id=v_user_id and language_code=p_language_code;
  select coalesce(sum(xp),0)::integer into v_today_xp
  from public.gamification_xp_events where user_id=v_user_id and language_code=p_language_code and event_date=(timezone('Asia/Kolkata',now()))::date;
  insert into public.gamification_settings(user_id,language_code) values(v_user_id,p_language_code) on conflict do nothing;
  select daily_goal_xp into v_goal from public.gamification_settings where user_id=v_user_id and language_code=p_language_code;

  with active_days as (
    select distinct event_date from public.gamification_xp_events
    where user_id=v_user_id and language_code=p_language_code
      and event_date <= (timezone('Asia/Kolkata',now()))::date
      and event_date >= (timezone('Asia/Kolkata',now()))::date - 365
  ), anchor as (
    select case
      when exists(select 1 from active_days where event_date=(timezone('Asia/Kolkata',now()))::date)
        then (timezone('Asia/Kolkata',now()))::date
      when exists(select 1 from active_days where event_date=(timezone('Asia/Kolkata',now()))::date - 1)
        then (timezone('Asia/Kolkata',now()))::date - 1
      else null
    end as day
  ), streak_days as (
    select a.day - d.n as expected_day
    from anchor a
    cross join lateral generate_series(0,365) as d(n)
    where a.day is not null
  )
  select count(*)::integer into v_streak
  from streak_days sd
  where exists(select 1 from active_days ad where ad.event_date=sd.expected_day)
    and not exists(
      select 1 from streak_days later
      where later.expected_day > sd.expected_day
        and not exists(select 1 from active_days ad2 where ad2.event_date=later.expected_day)
    );

  v_level := greatest(1, floor(v_total_xp / 100.0)::integer + 1);
  v_next_level_xp := v_level * 100;
  v_progress := v_total_xp - ((v_level - 1) * 100);
  v_achievements := jsonb_build_array(
    jsonb_build_object('code','first_steps','title','First steps','description','Earn your first XP','unlocked',v_total_xp >= 1,'threshold',1),
    jsonb_build_object('code','xp_100','title','Century learner','description','Earn 100 XP','unlocked',v_total_xp >= 100,'threshold',100),
    jsonb_build_object('code','xp_500','title','Dedicated learner','description','Earn 500 XP','unlocked',v_total_xp >= 500,'threshold',500),
    jsonb_build_object('code','xp_1000','title','Language explorer','description','Earn 1,000 XP','unlocked',v_total_xp >= 1000,'threshold',1000),
    jsonb_build_object('code','streak_3','title','Three-day rhythm','description','Learn on three consecutive days','unlocked',v_streak >= 3,'threshold',3)
  );
  return jsonb_build_object(
    'language_code',p_language_code,'total_xp',v_total_xp,'today_xp',v_today_xp,
    'daily_goal_xp',v_goal,'daily_goal_percent',least(100,round(v_today_xp::numeric / nullif(v_goal,0) * 100)),
    'streak_days',v_streak,'level',v_level,'level_progress_xp',v_progress,
    'next_level_at_xp',v_next_level_xp,'achievements',v_achievements,
    'timezone','Asia/Kolkata'
  );
end;
$$;
revoke all on function public.get_gamification_summary(text) from public, anon;
grant execute on function public.get_gamification_summary(text) to authenticated;
