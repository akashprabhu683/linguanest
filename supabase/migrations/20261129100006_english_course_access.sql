-- Phase 19A follow-up: English is always accessible without counting as an additional language.
CREATE OR REPLACE FUNCTION public.start_lesson(p_lesson_id uuid)
 RETURNS lesson_progress
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_progress public.lesson_progress;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select l.language_code into v_language_code
  from public.lessons l
  where l.id = p_lesson_id and l.is_published = true;

  if not found then
    raise exception 'Lesson is unavailable' using errcode = '22023';
  end if;

  if v_language_code <> 'en' and not exists (
    select 1 from public.user_languages ul
    where ul.user_id = v_user_id
      and ul.language_code = v_language_code
      and ul.is_active = true
  ) then
    raise exception 'Select this lesson language before starting' using errcode = '42501';
  end if;

  insert into public.lesson_progress (user_id, lesson_id)
  values (v_user_id, p_lesson_id)
  on conflict (user_id, lesson_id)
  do update set last_accessed_at = now()
  returning * into v_progress;

  return v_progress;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.submit_lesson_exercise(p_exercise_id uuid, p_answer jsonb)
 RETURNS TABLE(is_correct boolean, explanation text, completed_exercises integer, total_exercises integer, lesson_completed boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if v_language_code <> 'en' and not exists(select 1 from public.user_languages ul where ul.user_id=v_user_id and ul.language_code=v_language_code and ul.is_active=true) then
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
$function$
;

CREATE OR REPLACE FUNCTION public.review_vocabulary_item(p_vocabulary_item_id uuid, p_mark_known boolean)
 RETURNS vocabulary_progress
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if v_language_code <> 'en' and not exists (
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_gamification_summary(p_language_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
  if p_language_code <> 'en' and not exists(select 1 from public.user_languages ul where ul.user_id=v_user_id and ul.language_code=p_language_code and ul.is_active=true) then
    raise exception 'Select this language before viewing rewards' using errcode='42501';
  end if;
  select coalesce(sum(xp),0)::integer into v_total_xp
  from public.gamification_xp_events where user_id=v_user_id and language_code=p_language_code;
  select coalesce(sum(xp),0)::integer into v_today_xp
  from public.gamification_xp_events where user_id=v_user_id and language_code=p_language_code and event_date=(timezone('Asia/Kolkata',now()))::date;
  select coalesce((
    select gs.daily_goal_xp from public.gamification_settings gs
    where gs.user_id=v_user_id and gs.language_code=p_language_code
  ),30) into v_goal;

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
    jsonb_build_object('code','streak_3','title','Three-day rhythm','description','Learn on three consecutive days','unlocked',exists(
      select 1 from public.gamification_xp_events a
      join public.gamification_xp_events b
        on b.user_id=a.user_id and b.language_code=a.language_code and b.event_date=a.event_date + 1
      join public.gamification_xp_events c
        on c.user_id=a.user_id and c.language_code=a.language_code and c.event_date=a.event_date + 2
      where a.user_id=v_user_id and a.language_code=p_language_code
        and a.event_date <= (timezone('Asia/Kolkata',now()))::date - 2
    ),'threshold',3)
  );
  return jsonb_build_object(
    'language_code',p_language_code,'total_xp',v_total_xp,'today_xp',v_today_xp,
    'daily_goal_xp',v_goal,'daily_goal_percent',least(100,round(v_today_xp::numeric / nullif(v_goal,0) * 100)),
    'streak_days',v_streak,'level',v_level,'level_progress_xp',v_progress,
    'next_level_at_xp',v_next_level_xp,'achievements',v_achievements,
    'timezone','Asia/Kolkata'
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.update_daily_learning_goal(p_language_code text, p_goal_xp integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if p_goal_xp is null or p_goal_xp < 10 or p_goal_xp > 200 or mod(p_goal_xp,10) <> 0 then
    raise exception 'Choose a daily goal between 10 and 200 XP in steps of 10.' using errcode='22023';
  end if;
  if p_language_code <> 'en' and not exists (
    select 1 from public.user_languages ul
    where ul.user_id=v_user_id and ul.language_code=p_language_code and ul.is_active=true
  ) then
    raise exception 'Select this language before changing its daily goal.' using errcode='42501';
  end if;
  insert into public.gamification_settings(user_id,language_code,daily_goal_xp,updated_at)
  values(v_user_id,p_language_code,p_goal_xp,now())
  on conflict(user_id,language_code) do update
    set daily_goal_xp=excluded.daily_goal_xp, updated_at=now();
  return p_goal_xp;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_learning_analytics(p_language_code text, p_timezone text DEFAULT 'UTC'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_timezone text := coalesce(nullif(btrim(p_timezone), ''), 'UTC');
  v_today date;
  v_week_start date;
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if nullif(btrim(p_language_code), '') is null then
    raise exception 'Choose a learning language first.' using errcode = '22023';
  end if;

  if p_language_code <> 'en' and not exists (
    select 1
    from public.user_languages ul
    where ul.user_id = v_user_id
      and ul.language_code = p_language_code
      and ul.is_active = true
  ) then
    raise exception 'Select this language before viewing its progress.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_timezone_names tz where tz.name = v_timezone
  ) then
    raise exception 'The selected time zone is not valid.' using errcode = '22023';
  end if;

  v_today := (pg_catalog.now() at time zone v_timezone)::date;
  v_week_start := pg_catalog.date_trunc('week', v_today::timestamp)::date;

  with
  lesson_totals as (
    select
      count(*)::integer as total_lessons
    from public.lessons l
    where l.language_code = p_language_code
      and l.is_published = true
  ),
  completed_totals as (
    select count(*)::integer as completed_lessons
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = v_user_id
      and lp.status = 'completed'
      and l.language_code = p_language_code
      and l.is_published = true
  ),
  attempt_totals as (
    select
      count(*)::integer as total_attempts,
      count(*) filter (where la.is_correct)::integer as correct_attempts
    from public.lesson_attempts la
    join public.lesson_exercises le on le.id = la.exercise_id
    join public.lessons l on l.id = le.lesson_id
    where la.user_id = v_user_id
      and l.language_code = p_language_code
      and l.is_published = true
  ),
  category_totals as (
    select
      l.category_code,
      count(*)::integer as total_attempts,
      count(*) filter (where la.is_correct)::integer as correct_attempts
    from public.lesson_attempts la
    join public.lesson_exercises le on le.id = la.exercise_id
    join public.lessons l on l.id = le.lesson_id
    where la.user_id = v_user_id
      and l.language_code = p_language_code
      and l.is_published = true
    group by l.category_code
  ),
  daily_attempts as (
    select
      (la.attempted_at at time zone v_timezone)::date as activity_day,
      count(*)::integer as attempts,
      count(*) filter (where la.is_correct)::integer as correct_attempts
    from public.lesson_attempts la
    join public.lesson_exercises le on le.id = la.exercise_id
    join public.lessons l on l.id = le.lesson_id
    where la.user_id = v_user_id
      and l.language_code = p_language_code
      and l.is_published = true
      and la.attempted_at >= ((v_today - 6)::timestamp at time zone v_timezone)
      and la.attempted_at < ((v_today + 1)::timestamp at time zone v_timezone)
    group by (la.attempted_at at time zone v_timezone)::date
  ),
  daily_completions as (
    select
      (lp.completed_at at time zone v_timezone)::date as activity_day,
      count(*)::integer as completed_lessons
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = v_user_id
      and lp.status = 'completed'
      and lp.completed_at is not null
      and l.language_code = p_language_code
      and l.is_published = true
      and lp.completed_at >= ((v_today - 6)::timestamp at time zone v_timezone)
      and lp.completed_at < ((v_today + 1)::timestamp at time zone v_timezone)
    group by (lp.completed_at at time zone v_timezone)::date
  ),
  weekly_attempts as (
    select
      pg_catalog.date_trunc('week', la.attempted_at at time zone v_timezone)::date as week_start,
      count(*)::integer as attempts,
      count(*) filter (where la.is_correct)::integer as correct_attempts
    from public.lesson_attempts la
    join public.lesson_exercises le on le.id = la.exercise_id
    join public.lessons l on l.id = le.lesson_id
    where la.user_id = v_user_id
      and l.language_code = p_language_code
      and l.is_published = true
      and la.attempted_at >= ((v_week_start - 21)::timestamp at time zone v_timezone)
      and la.attempted_at < ((v_week_start + 7)::timestamp at time zone v_timezone)
    group by pg_catalog.date_trunc('week', la.attempted_at at time zone v_timezone)::date
  ),
  weekly_completions as (
    select
      pg_catalog.date_trunc('week', lp.completed_at at time zone v_timezone)::date as week_start,
      count(*)::integer as completed_lessons
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    where lp.user_id = v_user_id
      and lp.status = 'completed'
      and lp.completed_at is not null
      and l.language_code = p_language_code
      and l.is_published = true
      and lp.completed_at >= ((v_week_start - 21)::timestamp at time zone v_timezone)
      and lp.completed_at < ((v_week_start + 7)::timestamp at time zone v_timezone)
    group by pg_catalog.date_trunc('week', lp.completed_at at time zone v_timezone)::date
  )
  select pg_catalog.jsonb_build_object(
    'language_code', p_language_code,
    'summary', (
      select pg_catalog.jsonb_build_object(
        'total_lessons', lt.total_lessons,
        'completed_lessons', ct.completed_lessons,
        'completion_percent', pg_catalog.round(
          100.0 * ct.completed_lessons / nullif(lt.total_lessons, 0), 1
        ),
        'total_attempts', at.total_attempts,
        'correct_attempts', at.correct_attempts,
        'accuracy_percent', pg_catalog.round(
          100.0 * at.correct_attempts / nullif(at.total_attempts, 0), 1
        ),
        'vocabulary_reviewed', vc.vocabulary_reviewed,
        'vocabulary_known', vc.vocabulary_known,
        'vocabulary_review_count', vc.vocabulary_review_count
      )
      from lesson_totals lt
      cross join completed_totals ct
      cross join attempt_totals at
      cross join lateral (
        select
          count(*)::integer as vocabulary_reviewed,
          count(*) filter (where vp.status = 'known')::integer as vocabulary_known,
          coalesce(sum(vp.review_count), 0)::integer as vocabulary_review_count
        from public.vocabulary_progress vp
        join public.vocabulary_items vi on vi.id = vp.vocabulary_item_id
        where vp.user_id = v_user_id
          and vi.language_code = p_language_code
          and vi.is_published = true
      ) vc
    ),
    'category_performance', (
      select coalesce(
        pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'category_code', lc.code,
            'category_name', lc.name,
            'total_attempts', coalesce(ct.total_attempts, 0),
            'correct_attempts', coalesce(ct.correct_attempts, 0),
            'accuracy_percent', pg_catalog.round(
              100.0 * ct.correct_attempts / nullif(ct.total_attempts, 0), 1
            )
          ) order by lc.sort_order
        ),
        '[]'::jsonb
      )
      from public.learning_categories lc
      left join category_totals ct on ct.category_code = lc.code
    ),
    'daily_activity', (
      select coalesce(
        pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'date', d.activity_day,
            'attempts', coalesce(da.attempts, 0),
            'correct_attempts', coalesce(da.correct_attempts, 0),
            'completed_lessons', coalesce(dc.completed_lessons, 0),
            'activity_count', coalesce(da.attempts, 0) + coalesce(dc.completed_lessons, 0)
          ) order by d.activity_day
        ),
        '[]'::jsonb
      )
      from (
        select generate_series((v_today - 6)::timestamp, v_today::timestamp, interval '1 day')::date as activity_day
      ) d
      left join daily_attempts da on da.activity_day = d.activity_day
      left join daily_completions dc on dc.activity_day = d.activity_day
    ),
    'weekly_activity', (
      select coalesce(
        pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'week_start', w.week_start,
            'attempts', coalesce(wa.attempts, 0),
            'correct_attempts', coalesce(wa.correct_attempts, 0),
            'completed_lessons', coalesce(wc.completed_lessons, 0),
            'activity_count', coalesce(wa.attempts, 0) + coalesce(wc.completed_lessons, 0)
          ) order by w.week_start
        ),
        '[]'::jsonb
      )
      from (
        select generate_series((v_week_start - 21)::timestamp, v_week_start::timestamp, interval '7 days')::date as week_start
      ) w
      left join weekly_attempts wa on wa.week_start = w.week_start
      left join weekly_completions wc on wc.week_start = w.week_start
    )
  )
  into v_result;

  return v_result;
end;
$function$
;
