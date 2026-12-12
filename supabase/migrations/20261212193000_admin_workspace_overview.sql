create or replace function public.admin_get_workspace_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role = 'admin'
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  with user_rows as (
    select
      u.id,
      lower(coalesce(u.email, '')) as email,
      coalesce(nullif(trim(p.display_name), ''), 'Learner') as display_name,
      ur.role,
      u.created_at,
      coalesce(active.language_code, 'en') as active_language,
      coalesce(lp.completed_lessons, 0) as completed_lessons,
      coalesce(lp.started_lessons, 0) as started_lessons,
      coalesce(lp.total_attempts, 0) as total_attempts,
      coalesce(lp.correct_attempts, 0) as correct_attempts,
      coalesce(xp.total_xp, 0) as total_xp
    from auth.users u
    join public.user_roles ur on ur.user_id = u.id
    left join public.profiles p on p.id = u.id
    left join lateral (
      select ul.language_code
      from public.user_languages ul
      where ul.user_id = u.id and ul.is_active
      order by ul.enrolled_at desc
      limit 1
    ) active on true
    left join lateral (
      select
        count(*) filter (where progress.status = 'completed')::integer as completed_lessons,
        count(*) filter (where progress.status <> 'completed')::integer as started_lessons,
        coalesce(sum(progress.attempt_count), 0)::integer as total_attempts,
        coalesce(sum(progress.correct_exercises), 0)::integer as correct_attempts
      from public.lesson_progress progress
      where progress.user_id = u.id
    ) lp on true
    left join lateral (
      select coalesce(sum(events.xp), 0)::integer as total_xp
      from public.gamification_xp_events events
      where events.user_id = u.id
    ) xp on true
  ),
  course_rows as (
    select
      lang.code,
      lang.name,
      lang.native_name,
      lang.is_active,
      count(distinct lesson.id)::integer as lesson_count,
      count(distinct lesson.id) filter (where lesson.is_published)::integer as published_lessons,
      count(distinct lesson.id) filter (where not lesson.is_published)::integer as draft_lessons,
      count(distinct exercise.id)::integer as exercise_count,
      (select count(*)::integer from public.vocabulary_items vi where vi.language_code = lang.code) as vocabulary_count,
      (select count(*)::integer from public.vocabulary_items vi where vi.language_code = lang.code and vi.is_published) as published_vocabulary,
      count(distinct progress.user_id)::integer as learners_with_progress,
      count(distinct progress.user_id) filter (where progress.status = 'completed')::integer as learners_with_completions
    from public.languages lang
    left join public.lessons lesson on lesson.language_code = lang.code
    left join public.lesson_exercises exercise on exercise.lesson_id = lesson.id
    left join public.lesson_progress progress on progress.lesson_id = lesson.id
    group by lang.code, lang.name, lang.native_name, lang.is_active, lang.sort_order
    order by lang.sort_order, lang.name
  )
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'accounts', (select count(*)::integer from user_rows),
      'learners', (select count(*)::integer from user_rows where role = 'learner'),
      'admins', (select count(*)::integer from user_rows where role = 'admin'),
      'lessons', (select count(*)::integer from public.lessons),
      'published_lessons', (select count(*)::integer from public.lessons where is_published),
      'exercises', (select count(*)::integer from public.lesson_exercises),
      'vocabulary', (select count(*)::integer from public.vocabulary_items),
      'published_vocabulary', (select count(*)::integer from public.vocabulary_items where is_published),
      'lesson_completions', (select count(*)::integer from public.lesson_progress where status = 'completed'),
      'exercise_attempts', (select count(*)::integer from public.lesson_attempts),
      'correct_attempts', (select count(*)::integer from public.lesson_attempts where is_correct)
    ),
    'users', coalesce((select jsonb_agg(to_jsonb(u) order by u.created_at desc) from user_rows u), '[]'::jsonb),
    'courses', coalesce((select jsonb_agg(to_jsonb(c) order by c.code) from course_rows c), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_get_workspace_overview() from public, anon;
grant execute on function public.admin_get_workspace_overview() to authenticated;
