-- Phase 2: compact learner dashboard summary.
-- English is the implicit default course; only the additional language needs enrolment.

create or replace function public.get_dashboard_overview(p_language_code text)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (pg_catalog.now() at time zone 'Asia/Kolkata')::date;
  v_total_lessons integer := 0;
  v_completed_lessons integer := 0;
  v_total_xp integer := 0;
  v_today_xp integer := 0;
  v_daily_goal_xp integer := 30;
  v_streak_days integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if nullif(pg_catalog.btrim(p_language_code), '') is null then
    raise exception 'Choose a learning language first.' using errcode = '22023';
  end if;

  if p_language_code <> 'en' and not exists (
    select 1
    from public.user_languages ul
    where ul.user_id = v_user_id
      and ul.language_code = p_language_code
      and ul.is_active = true
  ) then
    raise exception 'Select this language before viewing its dashboard.' using errcode = '42501';
  end if;

  select count(*)::integer
    into v_total_lessons
    from public.lessons l
   where l.language_code = p_language_code
     and l.is_published = true;

  select count(*)::integer
    into v_completed_lessons
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
   where lp.user_id = v_user_id
     and lp.status = 'completed'
     and l.language_code = p_language_code
     and l.is_published = true;

  select coalesce(pg_catalog.sum(xp), 0)::integer
    into v_total_xp
    from public.gamification_xp_events
   where user_id = v_user_id
     and language_code = p_language_code;

  select coalesce(pg_catalog.sum(xp), 0)::integer
    into v_today_xp
    from public.gamification_xp_events
   where user_id = v_user_id
     and language_code = p_language_code
     and event_date = v_today;

  select coalesce((
    select gs.daily_goal_xp
      from public.gamification_settings gs
     where gs.user_id = v_user_id
       and gs.language_code = p_language_code
  ), 30)
    into v_daily_goal_xp;

  with active_days as (
    select distinct event_date
      from public.gamification_xp_events
     where user_id = v_user_id
       and language_code = p_language_code
       and event_date <= v_today
       and event_date >= v_today - 365
  ),
  anchor as (
    select case
      when exists (select 1 from active_days where event_date = v_today) then v_today
      when exists (select 1 from active_days where event_date = v_today - 1) then v_today - 1
      else null
    end as day
  )
  select case
    when anchor.day is null then 0
    else coalesce((
      select min(days.n)::integer
        from pg_catalog.generate_series(0, 365) as days(n)
       where not exists (
         select 1 from active_days
          where event_date = anchor.day - days.n
       )
    ), 366)
  end
    into v_streak_days
    from anchor;

  return pg_catalog.jsonb_build_object(
    'language_code', p_language_code,
    'total_lessons', v_total_lessons,
    'completed_lessons', v_completed_lessons,
    'completion_percent', case
      when v_total_lessons = 0 then 0
      else pg_catalog.round(100.0 * v_completed_lessons / v_total_lessons)::integer
    end,
    'total_xp', v_total_xp,
    'today_xp', v_today_xp,
    'daily_goal_xp', v_daily_goal_xp,
    'daily_goal_percent', least(100, pg_catalog.round(100.0 * v_today_xp / nullif(v_daily_goal_xp, 0))::integer),
    'streak_days', v_streak_days
  );
end;
$$;

revoke all on function public.get_dashboard_overview(text) from public, anon, authenticated;
grant execute on function public.get_dashboard_overview(text) to authenticated;
