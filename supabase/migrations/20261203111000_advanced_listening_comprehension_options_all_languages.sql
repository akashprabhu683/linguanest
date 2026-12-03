-- Replace generic advanced listening distractors with incomplete/reordered
-- interpretations grounded in the same lesson translation.
with source as (
  select e.id as exercise_id,
         nullif(btrim(l.content #>> '{sections,0,examples,0,translation}'), '') as translation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join public.curriculum_module_lessons cml on cml.lesson_id=l.id
  join public.curriculum_modules m on m.id=cml.module_id
  where e.exercise_type='listening'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
), built as (
  select exercise_id,translation,
         case
           when array_length(string_to_array(translation,'. '),1)>1 then
             (select string_agg(part,'. ' order by ordinality desc)
              from unnest(string_to_array(translation,'. ')) with ordinality as p(part,ordinality))
           when position(', ' in translation)>0 then
             substring(translation from position(', ' in translation)+2) || ', ' ||
             substring(translation from 1 for position(', ' in translation)-1)
           else left(translation,greatest(1,length(translation)-10)) || '…'
         end as reordered_text,
         case
           when array_length(string_to_array(translation,'. '),1)>1 then split_part(translation,'. ',1) || '.'
           when position(', ' in translation)>0 then split_part(translation,', ',1) || '.'
           else left(translation,greatest(1,length(translation)/2)) || '…'
         end as partial_text
  from source
  where translation is not null
), valid as (
  select * from built
  where translation<>reordered_text and translation<>partial_text and reordered_text<>partial_text
)
update public.lesson_exercises e
set options=jsonb_build_array(v.translation,v.reordered_text,v.partial_text)
from valid v
where e.id=v.exercise_id;

with source as (
  select e.id as exercise_id,
         nullif(btrim(l.content #>> '{sections,0,examples,0,translation}'), '') as translation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join public.curriculum_module_lessons cml on cml.lesson_id=l.id
  join public.curriculum_modules m on m.id=cml.module_id
  where e.exercise_type='listening'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(s.translation),
    explanation='The correct interpretation preserves the speaker’s main points and qualifications. The alternatives omit or reorder information from the recording.'
from source s
where a.exercise_id=s.exercise_id and s.translation is not null;