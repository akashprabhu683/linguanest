-- Flatten sentence-order options stored as a nested single array.
-- Keep private answer keys aligned with the resulting flat chunk array.
update public.lesson_exercises e
set options=e.options->0
from public.lessons l
join public.curriculum_module_lessons cml on cml.lesson_id=l.id
where e.lesson_id=l.id
  and e.exercise_type='sentence_order'
  and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and jsonb_typeof(e.options)='array'
  and jsonb_typeof(e.options->0)='array';

update private.lesson_exercise_answers a
set expected_answer=e.options
from public.lesson_exercises e
join public.lessons l on l.id=e.lesson_id
join public.curriculum_module_lessons cml on cml.lesson_id=l.id
where a.exercise_id=e.id
  and e.exercise_type='sentence_order'
  and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and jsonb_typeof(e.options)='array'
  and jsonb_typeof(e.options->0)='string';
