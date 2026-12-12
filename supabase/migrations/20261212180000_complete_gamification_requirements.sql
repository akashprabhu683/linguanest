-- Phase 7: complete vocabulary XP rewards, challenge counting, and weekly leaderboard.
-- Vocabulary reviews award at most 2 XP per word per learner per IST day.
-- The existing unique vocabulary reward index prevents duplicate daily rewards.

create or replace function public.review_vocabulary_item(
  p_vocabulary_item_id uuid,
  p_mark_known boolean
)
returns public.vocabulary_progress
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_progress public.vocabulary_progress;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select vi.language_code
  into v_language_code
  from public.vocabulary_items vi
  where vi.id = p_vocabulary_item_id
    and vi.is_published = true;

  if not found then
    raise exception 'Vocabulary item is unavailable' using errcode = '22023';
  end if;

  if v_language_code <> 'en' and not exists (
    select 1
    from public.user_languages ul
    where ul.user_id = v_user_id
      and ul.language_code = v_language_code
      and ul.is_active = true
  ) then
    raise exception 'Select this vocabulary language before reviewing' using errcode = '42501';
  end if;

  insert into public.vocabulary_progress (
    user_id, vocabulary_item_id, status, review_count, known_count,
    last_reviewed_at, updated_at
  )
  values (
    v_user_id, p_vocabulary_item_id,
    case when p_mark_known then 'known' else 'learning' end,
    1, case when p_mark_known then 1 else 0 end, now(), now()
  )
  on conflict (user_id, vocabulary_item_id) do update
  set
    status = case when p_mark_known then 'known' else 'learning' end,
    review_count = public.vocabulary_progress.review_count + 1,
    known_count = public.vocabulary_progress.known_count
      + case when p_mark_known then 1 else 0 end,
    last_reviewed_at = now(),
    updated_at = now()
  returning * into v_progress;

  -- A word can earn XP once per learner per language per IST day.
  perform private.award_learning_xp(
    v_user_id,
    v_language_code,
    'vocabulary',
    p_vocabulary_item_id,
    2,
    (timezone('Asia/Kolkata', now()))::date
  );

  return v_progress;
end;
$function$;

revoke all on function public.review_vocabulary_item(uuid, boolean) from public, anon;
grant execute on function public.review_vocabulary_item(uuid, boolean) to authenticated;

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
    where ul.user_id = v_user_id
      and ul.language_code = p_language_code
      and ul.is_active = true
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

  -- Count distinct exercises, not attempts, to prevent repeat-answer farming.
  select count(distinct la.exercise_id)::integer into v_correct_count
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
      ('correct_practice'::text, 'Practice streak'::text, 'Answer five different exercises correctly today'::text, 5, v_correct_count),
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
      progress = excluded.progress,
      completed_at = case
        when excluded.progress >= excluded.target
          then coalesce(public.daily_challenge_progress.completed_at, excluded.completed_at)
        else null
      end,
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
      when 'correct_practice' then 'Answer five different exercises correctly today'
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

create or replace function public.get_gamification_leaderboard(
  p_language_code text,
  p_limit integer default 10
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_today date := (timezone('Asia/Kolkata', now()))::date;
  v_week_start date := date_trunc('week', (timezone('Asia/Kolkata', now()))::date)::date;
  v_entries jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if nullif(btrim(p_language_code), '') is null then
    raise exception 'Choose a learning language first' using errcode = '22023';
  end if;
  if p_language_code <> 'en' and not exists (
    select 1 from public.user_languages ul
    where ul.user_id = v_user_id
      and ul.language_code = p_language_code
      and ul.is_active = true
  ) then
    raise exception 'Select this language before viewing its leaderboard' using errcode = '42501';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 50 then
    raise exception 'Leaderboard limit must be between 1 and 50' using errcode = '22023';
  end if;

  with weekly_totals as (
    select e.user_id, sum(e.xp)::integer as xp
    from public.gamification_xp_events e
    where e.language_code = p_language_code
      and e.event_date >= v_week_start
      and e.event_date <= v_today
    group by e.user_id
  ),
  ranked as (
    select wt.user_id, wt.xp,
      row_number() over (order by wt.xp desc, wt.user_id) as rank
    from weekly_totals wt
  ),
  visible as (
    select r.user_id, r.xp, r.rank
    from ranked r
    where r.rank <= p_limit or r.user_id = v_user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank', visible.rank,
    'label', case when visible.user_id = v_user_id then 'You'
      else 'Learner ' || lpad(visible.rank::text, 2, '0') end,
    'xp', visible.xp,
    'is_you', visible.user_id = v_user_id
  ) order by visible.rank), '[]'::jsonb)
  into v_entries
  from visible;

  return jsonb_build_object(
    'language_code', p_language_code,
    'week_start', v_week_start,
    'week_end', v_week_start + 6,
    'timezone', 'Asia/Kolkata',
    'entries', v_entries
  );
end;
$function$;

revoke all on function public.get_gamification_leaderboard(text, integer) from public, anon;
grant execute on function public.get_gamification_leaderboard(text, integer) to authenticated;
