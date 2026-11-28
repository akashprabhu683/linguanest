-- LinguaNest Phase 11: secure admin lesson and exercise management.
-- All privileged reads/writes run through admin-checked RPCs. Answer keys remain
-- in the private schema and are never granted to browser roles.

create or replace function public.admin_list_learning_content()
returns jsonb
language plpgsql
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

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', l.id,
      'language_code', l.language_code,
      'category_code', l.category_code,
      'slug', l.slug,
      'level', l.level,
      'title', l.title,
      'summary', l.summary,
      'estimated_minutes', l.estimated_minutes,
      'sort_order', l.sort_order,
      'is_published', l.is_published,
      'content', l.content,
      'exercises', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', e.id,
          'exercise_type', e.exercise_type,
          'prompt', e.prompt,
          'options', e.options,
          'position', e.position,
          'hint', coalesce(e.hint, ''),
          'expected_answer', a.expected_answer #>> '{}',
          'explanation', a.explanation
        ) order by e.position)
        from public.lesson_exercises e
        left join private.lesson_exercise_answers a on a.exercise_id = e.id
        where e.lesson_id = l.id
      ), '[]'::jsonb)
    ) order by lang.sort_order, l.level, cat.sort_order, l.sort_order
  ), '[]'::jsonb)
  into v_result
  from public.lessons l
  join public.languages lang on lang.code = l.language_code
  join public.learning_categories cat on cat.code = l.category_code;

  return v_result;
end;
$$;

create or replace function public.admin_save_learning_content(p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_lesson_id uuid;
  v_exercise jsonb;
  v_exercise_id uuid;
  v_position integer := 0;
  v_seen_ids uuid[] := array[]::uuid[];
  v_expected jsonb;
begin
  if v_user_id is null or not exists (
    select 1 from public.user_roles ur
    where ur.user_id = v_user_id and ur.role = 'admin'
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if jsonb_typeof(p_payload) <> 'object'
    or nullif(btrim(p_payload->>'language_code'), '') is null
    or nullif(btrim(p_payload->>'category_code'), '') is null
    or nullif(btrim(p_payload->>'slug'), '') is null
    or nullif(btrim(p_payload->>'title'), '') is null
    or nullif(btrim(p_payload->>'summary'), '') is null
    or jsonb_typeof(coalesce(p_payload->'content', '{}'::jsonb)) <> 'object'
    or jsonb_typeof(coalesce(p_payload->'exercises', '[]'::jsonb)) <> 'array'
  then
    raise exception 'Complete the lesson details and provide valid content and exercises.' using errcode = '22023';
  end if;

  if length(p_payload->>'title') > 160 or length(p_payload->>'slug') > 120
    or length(p_payload->>'summary') > 600 then
    raise exception 'Lesson title, slug, or summary is too long.' using errcode = '22023';
  end if;

  if p_payload ? 'id' and nullif(p_payload->>'id', '') is not null then
    v_lesson_id := (p_payload->>'id')::uuid;
    update public.lessons set
      language_code = p_payload->>'language_code',
      category_code = p_payload->>'category_code',
      slug = lower(btrim(p_payload->>'slug')),
      level = coalesce(nullif(p_payload->>'level',''), 'beginner'),
      title = btrim(p_payload->>'title'),
      summary = btrim(p_payload->>'summary'),
      estimated_minutes = coalesce((p_payload->>'estimated_minutes')::smallint, 5),
      sort_order = coalesce((p_payload->>'sort_order')::smallint, 1),
      is_published = coalesce((p_payload->>'is_published')::boolean, false),
      content = coalesce(p_payload->'content', '{}'::jsonb),
      updated_at = now()
    where id = v_lesson_id;
    if not found then raise exception 'Lesson not found.' using errcode = '22023'; end if;
  else
    insert into public.lessons (
      language_code, category_code, slug, level, title, summary,
      estimated_minutes, sort_order, is_published, content
    ) values (
      p_payload->>'language_code', p_payload->>'category_code',
      lower(btrim(p_payload->>'slug')), coalesce(nullif(p_payload->>'level',''), 'beginner'),
      btrim(p_payload->>'title'), btrim(p_payload->>'summary'),
      coalesce((p_payload->>'estimated_minutes')::smallint, 5),
      coalesce((p_payload->>'sort_order')::smallint, 1),
      coalesce((p_payload->>'is_published')::boolean, false),
      coalesce(p_payload->'content', '{}'::jsonb)
    ) returning id into v_lesson_id;
  end if;

  for v_exercise in select value from jsonb_array_elements(coalesce(p_payload->'exercises','[]'::jsonb))
  loop
    v_position := v_position + 1;
    if nullif(btrim(v_exercise->>'prompt'), '') is null
      or nullif(btrim(v_exercise->>'expected_answer'), '') is null
      or nullif(btrim(v_exercise->>'explanation'), '') is null
      or jsonb_typeof(coalesce(v_exercise->'options','[]'::jsonb)) <> 'array'
    then
      raise exception 'Each exercise needs a prompt, answer, explanation, and an options array.' using errcode = '22023';
    end if;

    if nullif(v_exercise->>'id','') is not null then
      v_exercise_id := (v_exercise->>'id')::uuid;
      if not exists (
        select 1 from public.lesson_exercises e
        where e.id = v_exercise_id and e.lesson_id = v_lesson_id
      ) then
        raise exception 'An exercise does not belong to this lesson.' using errcode = '42501';
      end if;
      update public.lesson_exercises set
        exercise_type = coalesce(nullif(v_exercise->>'exercise_type',''), 'multiple_choice'),
        prompt = btrim(v_exercise->>'prompt'),
        options = coalesce(v_exercise->'options','[]'::jsonb),
        position = v_position,
        hint = nullif(btrim(v_exercise->>'hint'),'')
      where id = v_exercise_id;
    else
      insert into public.lesson_exercises(lesson_id, exercise_type, prompt, options, position, hint)
      values (
        v_lesson_id,
        coalesce(nullif(v_exercise->>'exercise_type',''), 'multiple_choice'),
        btrim(v_exercise->>'prompt'),
        coalesce(v_exercise->'options','[]'::jsonb),
        v_position,
        nullif(btrim(v_exercise->>'hint'),'')
      ) returning id into v_exercise_id;
    end if;

    v_seen_ids := array_append(v_seen_ids, v_exercise_id);
    v_expected := to_jsonb(v_exercise->>'expected_answer');
    insert into private.lesson_exercise_answers(exercise_id, expected_answer, explanation)
    values (v_exercise_id, v_expected, btrim(v_exercise->>'explanation'))
    on conflict (exercise_id) do update set
      expected_answer = excluded.expected_answer,
      explanation = excluded.explanation;
  end loop;

  -- Removing an exercise that has learner attempts would destroy history. Reject
  -- that edit and ask the administrator to retain the exercise instead.
  if exists (
    select 1 from public.lesson_exercises e
    where e.lesson_id = v_lesson_id
      and not (e.id = any(v_seen_ids))
      and exists (select 1 from public.lesson_attempts a where a.exercise_id = e.id)
  ) then
    raise exception 'An exercise with learner attempts cannot be removed. Keep it in the lesson to preserve learning history.' using errcode = '22023';
  end if;

  delete from public.lesson_exercises e
  where e.lesson_id = v_lesson_id
    and not (e.id = any(v_seen_ids));

  return v_lesson_id;
end;
$$;

revoke all on function public.admin_list_learning_content() from public, anon, authenticated;
revoke all on function public.admin_save_learning_content(jsonb) from public, anon, authenticated;
grant execute on function public.admin_list_learning_content() to authenticated;
grant execute on function public.admin_save_learning_content(jsonb) to authenticated;
