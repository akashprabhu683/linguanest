-- Add fill-blank, listening, and structured matching exercises to mapped Grammar & Sentences lessons.
-- Reads examples from the first lesson section containing at least two examples.
-- Stage remains locked pending sentence-order authoring and quality review.
begin;
do $$
declare r record; v_ex uuid; v_pairs jsonb; v_left jsonb; v_right jsonb; v_options jsonb;
        v_examples jsonb; v_target text; v_translation text;
begin
 for r in
  select l.id,l.language_code,l.title,
    (select s->'examples' from jsonb_array_elements(l.content->'sections') s
      where jsonb_typeof(s->'examples')='array' and jsonb_array_length(s->'examples')>=2
      limit 1) as examples
  from public.lessons l
  join public.curriculum_module_lessons cml on cml.lesson_id=l.id
  join public.curriculum_modules cm on cm.id=cml.module_id
  where cm.stage_code='grammar-sentences'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
 loop
  v_examples:=r.examples;
  if v_examples is null then continue; end if;
  v_target:=v_examples->0->>'target';
  v_translation:=v_examples->0->>'translation';
  if coalesce(v_target,'')='' or coalesce(v_translation,'')='' then continue; end if;
  insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
  values(r.id,'fill_blank','Write the target-language sentence that means: '||v_translation,
         jsonb_build_array(v_target),4,'Use the sentence pattern shown in the lesson.')
  on conflict(lesson_id,position) do update set exercise_type=excluded.exercise_type,
    prompt=excluded.prompt,options=excluded.options,hint=excluded.hint
  returning id into v_ex;
  insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
  values(v_ex,to_jsonb(v_target),'The correct sentence is: '||v_target)
  on conflict(exercise_id) do update set expected_answer=excluded.expected_answer,explanation=excluded.explanation;
  v_options:=jsonb_build_array(v_translation,v_examples->1->>'translation',v_examples->2->>'translation');
  insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
  values(r.id,'listening','Listen to “'||v_target||'”. Choose the meaning you hear.',
         v_options,5,'Listen for the key verb and sentence pattern.')
  on conflict(lesson_id,position) do update set exercise_type=excluded.exercise_type,
    prompt=excluded.prompt,options=excluded.options,hint=excluded.hint
  returning id into v_ex;
  insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
  values(v_ex,to_jsonb(v_translation),'You heard: '||v_target||' — '||v_translation)
  on conflict(exercise_id) do update set expected_answer=excluded.expected_answer,explanation=excluded.explanation;
  select jsonb_object_agg(x->>'target',x->>'translation'),
         jsonb_agg(x->>'target'),jsonb_agg(x->>'translation')
  into v_pairs,v_left,v_right
  from jsonb_array_elements(v_examples) x
  where coalesce(x->>'target','')<>'' and coalesce(x->>'translation','')<>'';
  v_options:=jsonb_build_array(
    jsonb_build_object('kind','left','items',v_left),
    jsonb_build_object('kind','right','items',v_right));
  insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
  values(r.id,'matching','Match each target-language example with its English meaning.',
         v_options,6,'Match the complete example sentences by meaning.')
  on conflict(lesson_id,position) do update set exercise_type=excluded.exercise_type,
    prompt=excluded.prompt,options=excluded.options,hint=excluded.hint
  returning id into v_ex;
  insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
  values(v_ex,to_jsonb(v_pairs::text),'Each sentence is paired with its correct English meaning.')
  on conflict(exercise_id) do update set expected_answer=excluded.expected_answer,explanation=excluded.explanation;
 end loop;
end $$;
notify pgrst,'reload schema';
commit;