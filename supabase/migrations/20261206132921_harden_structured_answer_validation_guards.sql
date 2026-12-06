do $patch$
declare
  v_definition text := pg_get_functiondef('public.admin_save_learning_content(jsonb)'::regprocedure);
  v_old_matching text := $old$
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
$old$;
  v_new_matching text := $new$
      if jsonb_typeof(v_expected) <> 'object' then
        raise exception 'Matching exercises require a JSON object answer.' using errcode = '22023';
      end if;
      if (select count(*) from jsonb_object_keys(v_expected)) < 2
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
        raise exception 'Matching answers must exactly match the displayed left::right pairs.' using errcode = '22023';
      end if;
$new$;
  v_old_sentence text := $old$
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
$old$;
  v_new_sentence text := $new$
      if jsonb_typeof(v_expected) <> 'array' then
        raise exception 'Sentence-order exercises require a JSON array answer.' using errcode = '22023';
      end if;
      if jsonb_array_length(v_expected) < 2
        or jsonb_array_length(v_expected) <> jsonb_array_length(coalesce(v_exercise->'options','[]'::jsonb))
        or exists (
          select 1
          from jsonb_array_elements_text(v_expected) expected_part(value)
          where not (coalesce(v_exercise->'options','[]'::jsonb) @> jsonb_build_array(expected_part.value))
        ) then
        raise exception 'Sentence-order answers must contain every displayed sentence chunk exactly once.' using errcode = '22023';
      end if;
$new$;
begin
  if position(v_old_matching in v_definition)=0 then
    raise exception 'Could not locate matching validation block.';
  end if;
  if position(v_old_sentence in v_definition)=0 then
    raise exception 'Could not locate sentence-order validation block.';
  end if;
  v_definition := replace(v_definition,v_old_matching,v_new_matching);
  v_definition := replace(v_definition,v_old_sentence,v_new_sentence);
  execute v_definition;
end;
$patch$;
