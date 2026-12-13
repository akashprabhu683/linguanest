-- Persist one server-scored quiz session for each learner lesson attempt.
-- Existing answer-level lesson_attempts remain the source of truth and are linked
-- to the session that was active when each answer was submitted.

create table public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete restrict,
  language_code text not null references public.languages(code) on delete restrict,
  total_questions integer not null default 0 check (total_questions >= 0),
  correct_questions integer not null default 0 check (correct_questions >= 0 and correct_questions <= total_questions),
  solved_questions integer not null default 0 check (solved_questions >= 0 and solved_questions <= total_questions),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  score_percent integer not null default 0 check (score_percent between 0 and 100),
  status text not null default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint quiz_sessions_completion_consistency check (
    (status = 'completed' and completed_at is not null and total_questions > 0 and solved_questions = total_questions)
    or (status <> 'completed' and completed_at is null)
  )
);

create index quiz_sessions_user_started_idx
  on public.quiz_sessions(user_id, started_at desc);
create index quiz_sessions_lesson_idx
  on public.quiz_sessions(lesson_id, started_at desc);

alter table public.lesson_progress
  add column active_quiz_session_id uuid
  references public.quiz_sessions(id) on delete set null;

alter table public.lesson_attempts
  add column quiz_session_id uuid
  references public.quiz_sessions(id) on delete set null;

create index lesson_attempts_quiz_session_idx
  on public.lesson_attempts(quiz_session_id)
  where quiz_session_id is not null;
create index lesson_progress_active_quiz_session_idx
  on public.lesson_progress(active_quiz_session_id)
  where active_quiz_session_id is not null;

alter table public.quiz_sessions enable row level security;
revoke all on table public.quiz_sessions from public, anon, authenticated;
grant select on table public.quiz_sessions to authenticated;
create policy "Learners can read their own quiz sessions"
  on public.quiz_sessions
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.start_lesson(p_lesson_id uuid)
returns public.lesson_progress
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_total_questions integer;
  v_session_id uuid;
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

  select count(*)::integer into v_total_questions
  from public.lesson_exercises e where e.lesson_id = p_lesson_id;

  insert into public.lesson_progress (user_id, lesson_id)
  values (v_user_id, p_lesson_id)
  on conflict (user_id, lesson_id)
  do update set last_accessed_at = now();

  select lp.* into v_progress
  from public.lesson_progress lp
  where lp.user_id = v_user_id and lp.lesson_id = p_lesson_id
  for update;

  update public.quiz_sessions
  set status = 'abandoned'
  where user_id = v_user_id
    and lesson_id = p_lesson_id
    and status = 'in_progress';

  insert into public.quiz_sessions (
    user_id, lesson_id, language_code, total_questions
  ) values (
    v_user_id, p_lesson_id, v_language_code, v_total_questions
  ) returning id into v_session_id;

  update public.lesson_progress
  set active_quiz_session_id = v_session_id,
      last_accessed_at = now()
  where user_id = v_user_id and lesson_id = p_lesson_id
  returning * into v_progress;

  return v_progress;
end;
$function$;

create or replace function public.submit_lesson_exercise(p_exercise_id uuid, p_answer jsonb, p_session_id uuid)
returns table(
  is_correct boolean,
  explanation text,
  completed_exercises integer,
  total_exercises integer,
  lesson_completed boolean,
  correct_answer jsonb
)
language plpgsql
security definer
set search_path = ''
as $function$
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
  v_session_id uuid;
  v_active_session_id uuid;
  v_session_correct integer;
  v_session_solved integer;
  v_session_attempts integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;

  select e.lesson_id,l.language_code,e.exercise_type,a.expected_answer,a.explanation
  into v_lesson_id,v_language_code,v_exercise_type,v_expected,v_explanation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id=e.id
  where e.id=p_exercise_id and l.is_published=true;

  if not found then
    raise exception 'Exercise is unavailable' using errcode='22023';
  end if;

  if v_language_code <> 'en' and not exists(
    select 1 from public.user_languages ul
    where ul.user_id=v_user_id and ul.language_code=v_language_code and ul.is_active=true
  ) then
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

  insert into public.lesson_progress(user_id,lesson_id)
  values(v_user_id,v_lesson_id)
  on conflict(user_id,lesson_id) do nothing;

  select lp.active_quiz_session_id into v_active_session_id
  from public.lesson_progress lp
  where lp.user_id=v_user_id and lp.lesson_id=v_lesson_id
  for update;

  if p_session_id is not null and p_session_id is distinct from v_active_session_id then
    raise exception 'This quiz session is no longer active. Reopen the lesson to start a new attempt.' using errcode='22023';
  end if;
  v_session_id := coalesce(p_session_id, v_active_session_id);

  if v_session_id is null then
    insert into public.quiz_sessions(user_id,lesson_id,language_code,total_questions)
    select v_user_id,v_lesson_id,v_language_code,count(*)::integer
    from public.lesson_exercises where lesson_id=v_lesson_id
    returning id into v_session_id;

    insert into public.lesson_progress(user_id,lesson_id,active_quiz_session_id)
    values(v_user_id,v_lesson_id,v_session_id)
    on conflict(user_id,lesson_id) do update
      set active_quiz_session_id=excluded.active_quiz_session_id;
  end if;

  if not exists (
    select 1 from public.quiz_sessions qs
    where qs.id=v_session_id and qs.user_id=v_user_id
      and qs.lesson_id=v_lesson_id and qs.status='in_progress'
      and exists (
        select 1 from public.lesson_progress lp
        where lp.user_id=v_user_id and lp.lesson_id=v_lesson_id
          and lp.active_quiz_session_id=qs.id
      )
  ) then
    raise exception 'This quiz session is no longer active. Reopen the lesson to start a new attempt.' using errcode='22023';
  end if;

  insert into public.lesson_attempts(user_id,exercise_id,submitted_answer,is_correct,quiz_session_id)
  values(v_user_id,p_exercise_id,coalesce(p_answer,'null'::jsonb),v_is_correct,v_session_id);

  select (count(*) filter (where first_try.first_correct))::integer,
         (count(*) filter (where first_try.solved))::integer
  into v_session_correct,v_session_solved
  from (
    select a.exercise_id,
           (array_agg(a.is_correct order by a.attempted_at, a.id))[1] as first_correct,
           bool_or(a.is_correct) as solved
    from public.lesson_attempts a
    where a.user_id=v_user_id and a.quiz_session_id=v_session_id
    group by a.exercise_id
  ) first_try;

  select count(*)::integer into v_session_attempts
  from public.lesson_attempts a
  where a.user_id=v_user_id and a.quiz_session_id=v_session_id;

  update public.quiz_sessions qs
  set correct_questions=coalesce(v_session_correct,0),
      solved_questions=coalesce(v_session_solved,0),
      attempt_count=coalesce(v_session_attempts,0),
      score_percent=case when qs.total_questions=0 then 0
        else round((coalesce(v_session_correct,0)::numeric * 100) / qs.total_questions)::integer end,
      status=case when qs.total_questions > 0 and coalesce(v_session_solved,0) >= qs.total_questions
        then 'completed' else 'in_progress' end,
      completed_at=case when qs.total_questions > 0 and coalesce(v_session_solved,0) >= qs.total_questions
        then coalesce(qs.completed_at,now()) else null end
  where qs.id=v_session_id and qs.user_id=v_user_id;

  if v_is_correct then
    perform private.award_learning_xp(v_user_id,v_language_code,'exercise',p_exercise_id,10);
  end if;

  select count(*)::integer into v_total
  from public.lesson_exercises e where e.lesson_id=v_lesson_id;

  select count(distinct a.exercise_id)::integer into v_completed
  from public.lesson_attempts a
  join public.lesson_exercises e on e.id=a.exercise_id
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

  return query select v_is_correct,v_explanation,v_completed,v_total,(v_completed>=v_total),v_expected;
end;
$function$;


-- Keep the original two-argument RPC for older clients while allowing the
-- current learner UI to bind each answer to the exact tab/session it started.
create or replace function public.submit_lesson_exercise(p_exercise_id uuid, p_answer jsonb)
returns table(
  is_correct boolean,
  explanation text,
  completed_exercises integer,
  total_exercises integer,
  lesson_completed boolean,
  correct_answer jsonb
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  return query
  select * from public.submit_lesson_exercise(p_exercise_id, p_answer, null::uuid);
end;
$function$;

revoke all on function public.submit_lesson_exercise(uuid,jsonb,uuid) from public, anon;
revoke all on function public.submit_lesson_exercise(uuid,jsonb) from public, anon;
grant execute on function public.submit_lesson_exercise(uuid,jsonb,uuid) to authenticated;
grant execute on function public.submit_lesson_exercise(uuid,jsonb) to authenticated;
