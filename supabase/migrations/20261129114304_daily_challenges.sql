-- Daily challenges: three distinct, language-scoped daily tasks with server-verified progress.
create table if not exists public.daily_challenge_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  challenge_date date not null,
  challenge_code text not null check (challenge_code in ('lesson_finisher','correct_practice','word_builder')),
  progress integer not null default 0 check (progress >= 0),
  target integer not null check (target > 0),
  reward_xp integer not null default 15 check (reward_xp > 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, language_code, challenge_date, challenge_code)
);

create index if not exists daily_challenge_progress_user_day_idx
  on public.daily_challenge_progress(user_id, language_code, challenge_date);

alter table public.daily_challenge_progress enable row level security;
revoke all on public.daily_challenge_progress from anon, authenticated;
drop policy if exists "Learners can read their daily challenges" on public.daily_challenge_progress;
create policy "Learners can read their daily challenges"
  on public.daily_challenge_progress for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.daily_challenge_progress to authenticated;

-- Extend the internal XP ledger writer to support one reward per completed challenge/day.
alter table public.gamification_xp_events
  drop constraint if exists gamification_xp_events_source_type_check;
alter table public.gamification_xp_events
  add constraint gamification_xp_events_source_type_check
  check (source_type = any (array['exercise','lesson','vocabulary','challenge']));

create unique index if not exists gamification_xp_events_challenge_unique
  on public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date)
  where source_type = 'challenge';

create or replace function private.award_learning_xp(
  p_user_id uuid,
  p_language_code text,
  p_source_type text,
  p_source_id uuid,
  p_xp integer,
  p_event_date date default (timezone('Asia/Kolkata', now()))::date
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_user_id is null or p_xp <= 0 or p_source_type not in ('exercise','lesson','vocabulary','challenge') then
    raise exception 'Invalid reward event' using errcode = '22023';
  end if;
  insert into public.gamification_settings(user_id, language_code)
  values (p_user_id, p_language_code) on conflict do nothing;
  if p_source_type = 'vocabulary' then
    insert into public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date, xp)
    values (p_user_id, p_language_code, p_source_type, p_source_id, p_event_date, p_xp)
    on conflict (user_id, language_code, source_type, source_id, event_date)
      where source_type = 'vocabulary' do nothing;
  elsif p_source_type = 'challenge' then
    insert into public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date, xp)
    values (p_user_id, p_language_code, p_source_type, p_source_id, p_event_date, p_xp)
    on conflict (user_id, language_code, source_type, source_id, event_date)
      where source_type = 'challenge' do nothing;
  else
    insert into public.gamification_xp_events(user_id, language_code, source_type, source_id, event_date, xp)
    values (p_user_id, p_language_code, p_source_type, p_source_id, p_event_date, p_xp)
    on conflict (user_id, language_code, source_type, source_id)
      where source_type in ('exercise','lesson') do nothing;
  end if;
  return found;
end;
$function$;

create or replace function public.get_daily_challenges(p_language_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_today date := (timezone('Asia/Kolkata', now()))::date;
  v_lesson_count integer;
  v_correct_count integer;
  v_word_count integer;
  v_challenge record;
  v_progress integer;
  v_row public.daily_challenge_progress;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if nullif(btrim(p_language_code), '') is null then
    raise exception 'Choose a learning language first' using errcode = '22023';
  end if;
  if p_language_code <> 'en' and not exists (
    select 1 from public.user_languages ul
    where ul.user_id = v_user_id and ul.language_code = p_language_code and ul.is_active = true
  ) then
    raise exception 'Select this language before viewing its challenges' using errcode = '42501';
  end if;

  select count(*)::integer into v_lesson_count
  from public.lesson_progress lp
  join public.lessons l on l.id = lp.lesson_id
  where lp.user_id = v_user_id and l.language_code = p_language_code
    and lp.status = 'completed' and lp.completed_at is not null
    and (lp.completed_at at time zone 'Asia/Kolkata')::date = v_today
    and l.is_published = true;

  select count(*)::integer into v_correct_count
  from public.lesson_attempts la
  join public.lesson_exercises le on le.id = la.exercise_id
  join public.lessons l on l.id = le.lesson_id
  where la.user_id = v_user_id and l.language_code = p_language_code
    and la.is_correct = true
    and (la.attempted_at at time zone 'Asia/Kolkata')::date = v_today
    and l.is_published = true;

  select count(*)::integer into v_word_count
  from public.vocabulary_progress vp
  join public.vocabulary_items vi on vi.id = vp.vocabulary_item_id
  where vp.user_id = v_user_id and vi.language_code = p_language_code
    and vi.is_published = true and vp.last_reviewed_at is not null
    and (vp.last_reviewed_at at time zone 'Asia/Kolkata')::date = v_today;

  for v_challenge in
    select * from (values
      ('lesson_finisher'::text, 'Lesson finisher'::text, 'Complete one lesson today'::text, 1, v_lesson_count),
      ('correct_practice'::text, 'Practice streak'::text, 'Answer five exercises correctly today'::text, 5, v_correct_count),
      ('word_builder'::text, 'Word builder'::text, 'Review five vocabulary words today'::text, 5, v_word_count)
    ) as c(code, title, description, target, current_progress)
  loop
    v_progress := least(v_challenge.target, v_challenge.current_progress);
    insert into public.daily_challenge_progress(
      user_id, language_code, challenge_date, challenge_code, progress, target, reward_xp, completed_at
    )
    values (
      v_user_id, p_language_code, v_today, v_challenge.code, v_progress, v_challenge.target, 15,
      case when v_progress >= v_challenge.target then now() else null end
    )
    on conflict (user_id, language_code, challenge_date, challenge_code)
    do update set
      progress = greatest(public.daily_challenge_progress.progress, excluded.progress),
      completed_at = coalesce(public.daily_challenge_progress.completed_at, excluded.completed_at),
      updated_at = now()
    returning * into v_row;

    if v_row.completed_at is not null then
      perform private.award_learning_xp(
        v_user_id, p_language_code, 'challenge', v_row.id, v_row.reward_xp, v_today
      );
    end if;
  end loop;

  select coalesce(jsonb_agg(jsonb_build_object(
    'code', d.challenge_code,
    'title', case d.challenge_code
      when 'lesson_finisher' then 'Lesson finisher'
      when 'correct_practice' then 'Practice streak'
      else 'Word builder'
    end,
    'description', case d.challenge_code
      when 'lesson_finisher' then 'Complete one lesson today'
      when 'correct_practice' then 'Answer five exercises correctly today'
      else 'Review five vocabulary words today'
    end,
    'progress', d.progress,
    'target', d.target,
    'reward_xp', d.reward_xp,
    'completed', d.completed_at is not null
  ) order by case d.challenge_code when 'lesson_finisher' then 1 when 'correct_practice' then 2 else 3 end), '[]'::jsonb)
  into v_result
  from public.daily_challenge_progress d
  where d.user_id = v_user_id and d.language_code = p_language_code and d.challenge_date = v_today;

  return jsonb_build_object(
    'language_code', p_language_code,
    'challenge_date', v_today,
    'timezone', 'Asia/Kolkata',
    'challenges', v_result
  );
end;
$function$;

revoke all on function public.get_daily_challenges(text) from public, anon;
grant execute on function public.get_daily_challenges(text) to authenticated;
revoke all on function private.award_learning_xp(uuid,text,text,uuid,integer,date) from public, anon, authenticated;
