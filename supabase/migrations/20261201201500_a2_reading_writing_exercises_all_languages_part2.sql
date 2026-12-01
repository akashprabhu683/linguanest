do $$
declare
  r record;
  v_target text;
  v_translation text;
  v_options jsonb;
  v_position smallint;
  v_id uuid;
  v_segments text[];
  v_ordered jsonb;
  v_tokens jsonb;
begin
  for r in
    select l.id,l.content
    from public.lessons l
    where l.slug in (
      'a2-reading-apartment-notice','a2-writing-absence-message',
      'a2-reading-course-schedule','a2-writing-meeting-reschedule',
      'a2-reading-health-centre','a2-writing-late-arrival',
      'a2-reading-museum-guide','a2-writing-thank-you-note',
      'a2-reading-library-rules','a2-writing-thank-you-message',
      'a2-reading-library-hours','a2-writing-meeting-change',
      'a2-reading-travel-advisory','a2-writing-information-request',
      'a2-reading-community-centre','a2-writing-appointment-change',
      'a2-reading-training-course','a2-writing-appointment-change'
    )
  loop
    v_target := r.content #>> '{sections,0,examples,0,target}';
    v_translation := r.content #>> '{sections,0,examples,0,translation}';
    if v_target is null or v_translation is null then continue; end if;
    select coalesce(max(position),0)+1 into v_position from public.lesson_exercises where lesson_id=r.id;

    v_options := jsonb_build_array(v_translation,'The passage gives instructions for preparing a meal.','The passage describes a person’s favourite sport.');
    insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
    values(r.id,'multiple_choice','Which English meaning best matches this text?',v_options,v_position,'Read for the main purpose and important details.')
    returning id into v_id;
    insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
    values(v_id,to_jsonb(v_translation),'The correct choice gives the meaning of the target-language text.');

    v_position := v_position+1;
    v_options := jsonb_build_array(v_target);
    insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
    values(r.id,'fill_blank','Write the complete target-language text that expresses: '||v_translation,v_options,v_position,'Use the complete passage from the lesson.')
    returning id into v_id;
    insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
    values(v_id,to_jsonb(v_target),'Compare the full target-language wording with the passage.');

    v_position := v_position+1;
    v_options := jsonb_build_array(v_translation,'It explains how to cook a traditional dish.','It describes a sports match and its result.');
    insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
    values(r.id,'listening','Listen to “'||v_target||'” and choose its meaning.',v_options,v_position,'Listen for the key information and overall purpose.')
    returning id into v_id;
    insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
    values(v_id,to_jsonb(v_translation),'The correct answer is the English meaning of the spoken passage.');

    v_position := v_position+1;
    v_options := jsonb_build_array(jsonb_build_object('kind','left','items',jsonb_build_array(v_target)),
      jsonb_build_object('kind','right','items',jsonb_build_array(v_translation)));
    insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
    values(r.id,'matching','Match the target-language text with its English meaning.',v_options,v_position,'Read both texts and connect the equivalent meanings.')
    returning id into v_id;
    insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
    values(v_id,jsonb_build_object(v_target,v_translation),'The two texts express the same information.');

    v_position := v_position+1;
    v_segments := regexp_split_to_array(v_target,'(?<=[.!?。！？؟])\s*');
    if coalesce(array_length(v_segments,1),0) < 2 then
      v_segments := array(select trim(x) from unnest(regexp_split_to_array(v_target,'[.!?。！？؟]+')) x where trim(x) <> '');
    end if;
    if coalesce(array_length(v_segments,1),0) < 2 then v_segments := array[v_target]; end if;
    v_ordered := to_jsonb(v_segments);
    select jsonb_agg(value order by ord desc) into v_tokens
    from jsonb_array_elements_text(v_ordered) with ordinality as t(value,ord);
    insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
    values(r.id,'sentence_order','Arrange the text segments in the order used in the passage.',v_tokens,v_position,'Use the passage structure and connecting ideas.')
    returning id into v_id;
    insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
    values(v_id,v_ordered,'The segments follow the original order of the passage.');
  end loop;
end $$;