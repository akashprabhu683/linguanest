create or replace function public.get_gamification_summary(p_language_code text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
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
$$;
revoke all on function public.get_gamification_summary(text) from public,anon;
grant execute on function public.get_gamification_summary(text) to authenticated;
