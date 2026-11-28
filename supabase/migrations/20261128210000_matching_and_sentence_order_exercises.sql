-- Phase 14: add matching and sentence-order exercise formats.
alter table public.lesson_exercises
  drop constraint if exists lesson_exercises_exercise_type_check;

alter table public.lesson_exercises
  add constraint lesson_exercises_exercise_type_check
  check (exercise_type in ('multiple_choice', 'fill_blank', 'listening', 'matching', 'sentence_order'));

create or replace function public.submit_lesson_exercise(p_exercise_id uuid,p_answer jsonb)
returns table(is_correct boolean,explanation text,completed_exercises integer,total_exercises integer,lesson_completed boolean)
language plpgsql security definer set search_path=''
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
  return query select v_is_correct,v_explanation,v_completed,v_total,(v_completed>=v_total);
end;
$$;

revoke all on function public.submit_lesson_exercise(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.submit_lesson_exercise(uuid,jsonb) to authenticated;
