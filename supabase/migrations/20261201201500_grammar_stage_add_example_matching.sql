with mapped as (
  select distinct l.id as lesson_id, l.language_code, l.title, l.content
  from public.lessons l
  join public.curriculum_module_lessons ml on ml.lesson_id=l.id
  join public.curriculum_modules m on m.id=ml.module_id
  where m.stage_code='grammar-sentences'
    and m.module_code in ('a1-core-grammar','a1-sentence-building')
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and l.is_published=true
), example_rows as (
  select m.lesson_id, m.language_code, m.title,
         ex->>'target' as target, ex->>'translation' as translation,
         row_number() over (partition by m.lesson_id order by sec_ord, ex_ord) as rn
  from mapped m
  cross join lateral jsonb_array_elements(coalesce(m.content->'sections','[]'::jsonb))
       with ordinality s(section,sec_ord)
  cross join lateral jsonb_array_elements(coalesce(s.section->'examples','[]'::jsonb))
       with ordinality e(ex,ex_ord)
  where nullif(ex->>'target','') is not null
    and nullif(ex->>'translation','') is not null
), pairs as (
  select lesson_id, language_code, title,
         jsonb_agg(target order by rn) filter (where rn<=3) as left_items,
         jsonb_agg(translation order by rn) filter (where rn<=3) as right_items,
         jsonb_object_agg(target,translation order by rn) filter (where rn<=3) as answer_map,
         count(*) filter (where rn<=3) as pair_count
  from example_rows
  group by lesson_id,language_code,title
), todo as (
  select p.*
  from pairs p
  where p.pair_count >= 2
    and not exists (
      select 1 from public.lesson_exercises e
      where e.lesson_id=p.lesson_id and e.exercise_type='matching'
    )
), inserted as (
  insert into public.lesson_exercises
    (lesson_id,exercise_type,prompt,options,position,hint)
  select t.lesson_id,'matching',
         'Match each expression with its English meaning.',
         jsonb_build_array(
           jsonb_build_object('kind','left','items',t.left_items),
           jsonb_build_object('kind','right','items',t.right_items)
         ),
         (select coalesce(max(e.position),0)+1 from public.lesson_exercises e where e.lesson_id=t.lesson_id),
         'Match each expression to the meaning that appears beside it in the lesson.'
  from todo t
  returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,t.answer_map,
       'Each expression is paired with its English meaning as shown in the lesson examples.'
from inserted i join todo t on t.lesson_id=i.lesson_id;