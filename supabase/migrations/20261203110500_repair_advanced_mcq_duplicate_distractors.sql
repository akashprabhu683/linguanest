-- Repair duplicate distractors by reversing full sentence order using the
-- lesson's own translated sentences, with a distinct single-sentence omission.
with source as (
  select e.id as exercise_id,
         nullif(btrim(l.content #>> '{sections,0,examples,0,translation}'), '') as translation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join public.curriculum_module_lessons cml on cml.lesson_id=l.id
  join public.curriculum_modules m on m.id=cml.module_id
  where e.exercise_type='multiple_choice'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
), built as (
  select s.exercise_id,s.translation,
         case
           when array_length(string_to_array(s.translation,'. '),1)>1 then
             (select string_agg(part,'. ' order by ordinality desc)
              from unnest(string_to_array(s.translation,'. ')) with ordinality as p(part,ordinality))
           when position(', ' in s.translation)>0 then
             substring(s.translation from position(', ' in s.translation)+2) || ', ' ||
             substring(s.translation from 1 for position(', ' in s.translation)-1)
           else left(s.translation,greatest(1,length(s.translation)-10)) || '…'
         end as reversed_text,
         case
           when array_length(string_to_array(s.translation,'. '),1)>1 then
             split_part(s.translation,'. ',1) || '.'
           when position(', ' in s.translation)>0 then
             split_part(s.translation,', ',1) || '.'
           else left(s.translation,greatest(1,length(s.translation)/2)) || '…'
         end as partial_text
  from source s
  where s.translation is not null
), valid as (
  select exercise_id,translation,reversed_text,partial_text
  from built
  where reversed_text<>translation and partial_text<>translation and reversed_text<>partial_text
)
update public.lesson_exercises e
set options=jsonb_build_array(v.translation,v.reversed_text,v.partial_text)
from valid v
where e.id=v.exercise_id;
