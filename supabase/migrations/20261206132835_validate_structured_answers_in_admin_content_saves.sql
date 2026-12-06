do $patch$
declare
  v_definition text := pg_get_functiondef('public.admin_save_learning_content(jsonb)'::regprocedure);
  v_old_declaration text := '  v_expected jsonb;' || E'\n';
  v_new_declaration text := '  v_expected jsonb;' || E'\n' ||
    '  v_expected_text text;' || E'\n' ||
    '  v_exercise_type text;' || E'\n';
  v_old_assignment text := '    v_expected := to_jsonb(v_exercise->>''expected_answer'');';
  v_new_assignment text := $replacement$
    v_exercise_type := coalesce(nullif(v_exercise->>'exercise_type',''), 'multiple_choice');
    v_expected_text := v_exercise->>'expected_answer';

    if v_exercise_type = 'matching' then
      begin
        v_expected := v_expected_text::jsonb;
      exception when others then
        raise exception 'Matching exercises require a valid JSON object answer.' using errcode = '22023';
      end;
      if jsonb_typeof(v_expected) <> 'object'
        or (select count(*) from jsonb_object_keys(v_expected)) < 2
        or jsonb_array_length(coalesce(v_exercise->'options','[]'::jsonb)) < 2
        or jsonb_array_length(coalesce(v_exercise->'options','[]'::jsonb)) <>
          (select count(*) from jsonb_object_keys(v_expected))
        or exists (
          select 1
          from jsonb_each_text(v_expected) pair
          where not exists (
            select 1
            from jsonb_array_elements_text(coalesce(v_exercise->'options','[]'::jsonb)) option_pair(value)
            where position('::' in option_pair.value) > 0
              and split_part(option_pair.value,'::',1) = pair.key
              and substring(option_pair.value from position('::' in option_pair.value)+2) = pair.value
          )
        ) then
        raise exception 'Matching answers must be a JSON object that exactly matches the displayed left::right pairs.' using errcode = '22023';
      end if;
    elsif v_exercise_type = 'sentence_order' then
      begin
        v_expected := v_expected_text::jsonb;
      exception when others then
        raise exception 'Sentence-order exercises require a valid JSON array answer.' using errcode = '22023';
      end;
      if jsonb_typeof(v_expected) <> 'array'
        or jsonb_array_length(v_expected) < 2
        or jsonb_array_length(v_expected) <> jsonb_array_length(coalesce(v_exercise->'options','[]'::jsonb))
        or exists (
          select 1
          from jsonb_array_elements_text(v_expected) expected_part(value)
          where not (coalesce(v_exercise->'options','[]'::jsonb) @> jsonb_build_array(expected_part.value))
        ) then
        raise exception 'Sentence-order answers must be a JSON array containing every displayed sentence chunk exactly once.' using errcode = '22023';
      end if;
    else
      v_expected := to_jsonb(v_expected_text);
    end if;
$replacement$;
begin
  if position(v_old_declaration in v_definition) = 0 then
    raise exception 'Could not locate the expected-answer declaration in admin_save_learning_content.';
  end if;
  if position(v_old_assignment in v_definition) = 0 then
    raise exception 'Could not locate the expected-answer assignment in admin_save_learning_content.';
  end if;
  v_definition := replace(v_definition, v_old_declaration, v_new_declaration);
  v_definition := replace(v_definition, v_old_assignment, v_new_assignment);
  execute v_definition;
end;
$patch$;
