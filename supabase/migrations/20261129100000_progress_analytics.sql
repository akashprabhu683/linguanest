-- Phase 15: authenticated, language-scoped learner progress analytics.
-- Activity buckets intentionally count lesson exercise attempts and completed lessons.
-- Vocabulary review history is currently stored as aggregate counters, not per-review events.

create or replace function public.get_learning_analytics(
  p_language_code text,
  p_timezone text default 'UTC'
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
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

  if not exists (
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
$$;

revoke all on function public.get_learning_analytics(text, text) from public, anon, authenticated;
grant execute on function public.get_learning_analytics(text, text) to authenticated;
