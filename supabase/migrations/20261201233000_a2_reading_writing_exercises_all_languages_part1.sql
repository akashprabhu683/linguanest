do $$
declare
  r record;
  src_parts text[];
  en_parts text[];
  left_items jsonb;
  right_items jsonb;
  match_answer jsonb;
  order_items jsonb;
  reversed_items jsonb;
  pos smallint;
  ex_id uuid;
  other_translations text[];
begin
  for r in
    select l.id,l.language_code,l.slug,l.title,
           l.content->'sections'->0->>'body' as passage,
           l.content->'sections'->0->'examples'->0->>'translation' as translation
    from public.lessons l
    where l.slug like 'a2-%'
      and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
      and l.is_published = true
  loop
    if not exists (select 1 from public.lesson_exercises e where e.lesson_id=r.id) then
      select coalesce(array_agg(x.translation),array[]::text[])
      into other_translations
      from (
        select l2.content->'sections'->0->'examples'->0->>'translation' as translation
        from public.lessons l2
        where l2.language_code=r.language_code and l2.id<>r.id
          and l2.slug like 'a2-%'
        order by l2.slug limit 3
      ) x;
      pos := 1;
      insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
      values(r.id,'multiple_choice','What is the main information in this text?',
        to_jsonb(array[r.translation] || coalesce(other_translations[1:3],array['It describes an unrelated event.','It gives a different instruction.','It discusses another place.'])),
        pos,'Read the whole text and choose the meaning that matches it.')
      returning id into ex_id;
      insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
      values(ex_id,to_jsonb(r.translation),'The passage means: '||r.translation);
      pos := pos+1;
      insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
      values(r.id,'fill_blank','Write the complete target-language text that expresses this meaning: '||r.translation,
        jsonb_build_array(r.passage),pos,'Use the complete text shown in the reading.')
      returning id into ex_id;
      insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
      values(ex_id,to_jsonb(r.passage),'The complete target-language text is: '||r.passage);
      pos := pos+1;
      insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
      values(r.id,'listening','Listen to “'||r.passage||'”. Choose the meaning you hear.',
        to_jsonb(array[r.translation] || coalesce(other_translations[1:2],array['The text gives a different time and place.','The text describes an unrelated activity.'])),
        pos,'Listen for the key details and the overall message.')
      returning id into ex_id;
      insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
      values(ex_id,to_jsonb(r.translation),'You heard: '||r.passage||' — '||r.translation);
      src_parts := array_remove(regexp_split_to_array(r.passage,'(?<=[.!?。！？])\s*'),'');
      en_parts := array_remove(regexp_split_to_array(r.translation,'(?<=[.!?])\s*'),'');
      if coalesce(array_length(src_parts,1),0) < 2 then
        src_parts := regexp_split_to_array(r.passage,'\s+');
      end if;
      if coalesce(array_length(en_parts,1),0) < 2 then
        en_parts := regexp_split_to_array(r.translation,'\s+');
      end if;
      left_items := jsonb_build_array(to_jsonb(src_parts[1]),to_jsonb(src_parts[2]));
      right_items := jsonb_build_array(to_jsonb(en_parts[1]),to_jsonb(en_parts[2]));
      match_answer := jsonb_build_object(src_parts[1],en_parts[1],src_parts[2],en_parts[2]);
      pos := pos+1;
      insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
      values(r.id,'matching','Match each part of the text with its English meaning.',
        jsonb_build_array(jsonb_build_object('kind','left','items',left_items),
                          jsonb_build_object('kind','right','items',right_items)),
        pos,'Match the information in the same order and context.')
      returning id into ex_id;
      insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
      values(ex_id,match_answer,'Match each target-language segment with its corresponding English segment.');
      order_items := to_jsonb(src_parts);
      reversed_items := to_jsonb(array(select v from unnest(src_parts) with ordinality u(v,n) order by n desc));
      pos := pos+1;
      insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
      values(r.id,'sentence_order','Arrange the sentences to rebuild the complete text.',
        reversed_items,pos,'Use the sequence of events and connecting ideas in the passage.')
      returning id into ex_id;
      insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
      values(ex_id,order_items,'Correct sequence: '||r.passage);
    end if;
  end loop;
end $$;