-- Map existing Elementary lessons into the A1-A2 Grammar and Sentences stage.
-- This is a locked scaffold: lessons remain unpublished to the new curriculum until
-- all five exercise types and protected answer keys are completed and verified.
begin;
do $$
declare r record; v_module uuid; v_n integer;
begin
 for r in
  select l.id as lesson_id,l.language_code,l.category_code,l.title,l.summary,
         row_number() over(partition by l.language_code order by l.sort_order,l.id)::integer as seq
  from public.lessons l
  where l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and l.level='elementary' and l.is_published=true
 loop
  v_n:=r.seq;
  insert into public.curriculum_modules
   (language_code,stage_code,module_code,title,description,learning_outcomes,content_outline,sort_order,status)
  values
   (r.language_code,'grammar-sentences',
    'a1a2-'||r.category_code||'-'||v_n,
    r.title,
    coalesce(r.summary,'Practise this language skill in context.'),
    jsonb_build_array('Understand the lesson pattern','Use the pattern in a complete sentence','Apply the skill in a familiar situation'),
    jsonb_build_object('source','existing-elementary-lesson','lesson_title',r.title,'exercise_upgrade_required',true),
    v_n,'planned')
  on conflict(language_code,module_code) do update
   set title=excluded.title,description=excluded.description,
       learning_outcomes=excluded.learning_outcomes,content_outline=excluded.content_outline,
       sort_order=excluded.sort_order,status='planned'
  returning id into v_module;
  insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
  values(v_module,r.lesson_id,1,true)
  on conflict(lesson_id) do update set module_id=excluded.module_id,sort_order=1,is_required=true;
 end loop;
end $$;
commit;