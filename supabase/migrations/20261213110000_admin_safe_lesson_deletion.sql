-- Safe administrator deletion for lessons that have never been used.
-- Learner history and curriculum assignments are preserved by refusing deletion.

create or replace function public.admin_delete_learning_lesson(p_lesson_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'admin'
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_lesson_id is null or not exists (
    select 1 from public.lessons l where l.id = p_lesson_id
  ) then
    raise exception 'Lesson not found.' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.lesson_progress progress
    where progress.lesson_id = p_lesson_id
  ) or exists (
    select 1
    from public.lesson_attempts attempt
    join public.lesson_exercises exercise on exercise.id = attempt.exercise_id
    where exercise.lesson_id = p_lesson_id
  ) then
    raise exception 'This lesson has learner history and cannot be deleted. Unpublish it instead to preserve progress and attempts.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.curriculum_module_lessons link
    where link.lesson_id = p_lesson_id
  ) then
    raise exception 'This lesson is assigned to a curriculum module. Remove or reassign the module link before deleting it.'
      using errcode = '22023';
  end if;

  delete from public.lessons
  where id = p_lesson_id;
end;
$$;

revoke all on function public.admin_delete_learning_lesson(uuid) from public, anon;
grant execute on function public.admin_delete_learning_lesson(uuid) to authenticated;
