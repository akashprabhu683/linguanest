-- Improve advanced-stage multiple-choice comprehension options.
-- Correct choices use the supplied English translation; distractors reuse lesson facts
-- but omit or reorder information instead of using unrelated generic statements.
with source as (
  select e.id as exercise_id,
         a.expected_answer,
         nullif(btrim(l.content #>> '{sections,0,examples,0,translation}'), '') as translation
  from public.lesson_exercises e
  join public.lessons l on l.id = e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id = e.id
  join public.curriculum_module_lessons cml on cml.lesson_id = l.id
  join public.curriculum_modules m on m.id = cml.module_id
  where e.exercise_type = 'multiple_choice'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
), variants as (
  select exercise_id,
         translation,
         case
           when position('. ' in translation) > 0 then
             regexp_replace(translation, '^([^.]*)\. (.*)$', '\\2. \\1.')
           when position(', ' in translation) > 0 then
             substring(translation from position(', ' in translation) + 2) || ', ' ||
             substring(translation from 1 for position(', ' in translation) - 1)
           else left(translation, greatest(1, length(translation) - 12)) || '…'
         end as reordered,
         case
           when position('. ' in translation) > 0 then
             split_part(translation, '. ', 1) || '.'
           when position(', ' in translation) > 0 then
             split_part(translation, ', ', 1) || '.'
           else left(translation, greatest(1, length(translation) / 2)) || '…'
         end as partial
  from source
  where translation is not null
), updates as (
  select exercise_id, translation,
         case when reordered = translation or reordered = partial
              then partial else reordered end as distractor_one,
         case when partial = translation or partial = reordered
              then left(translation, greatest(1, length(translation) - 8)) || '…'
              else partial end as distractor_two
  from variants
)
update public.lesson_exercises e
set prompt = 'Which English interpretation accurately preserves the information and qualifications in the lesson?',
    options = jsonb_build_array(u.translation, u.distractor_one, u.distractor_two)
from updates u
where e.id = u.exercise_id
  and u.translation <> ''
  and u.distractor_one <> ''
  and u.distractor_two <> ''
  and u.translation <> u.distractor_one
  and u.translation <> u.distractor_two;

with source as (
  select e.id as exercise_id,
         nullif(btrim(l.content #>> '{sections,0,examples,0,translation}'), '') as translation
  from public.lesson_exercises e
  join public.lessons l on l.id = e.lesson_id
  join public.curriculum_module_lessons cml on cml.lesson_id = l.id
  join public.curriculum_modules m on m.id = cml.module_id
  where e.exercise_type = 'multiple_choice'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
)
update private.lesson_exercise_answers a
set expected_answer = to_jsonb(s.translation),
    explanation = 'The correct choice preserves the lesson’s main information and its qualifications. The other choices omit or reorder part of the message.'
from source s
where a.exercise_id = s.exercise_id
  and s.translation is not null;