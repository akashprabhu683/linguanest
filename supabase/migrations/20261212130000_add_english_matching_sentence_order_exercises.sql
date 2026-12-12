-- Phase 5: ensure the default English course covers every required quiz format.
-- Existing learner UI and grading RPC already support matching and sentence order.
-- Add one beginner exercise of each missing format without changing completed lessons.

with target_lessons as (
  select id, slug
  from public.lessons
  where language_code = 'en'
    and is_published = true
    and slug in ('introducing-yourself', 'basic-word-order')
),
new_exercises as (
  insert into public.lesson_exercises (
    lesson_id, exercise_type, prompt, options, position, hint
  )
  select
    target.id,
    content.exercise_type,
    content.prompt,
    content.options,
    coalesce((select max(existing.position) + 1
      from public.lesson_exercises existing
      where existing.lesson_id = target.id), 1),
    content.hint
  from target_lessons target
  join (values
    (
      'introducing-yourself',
      'matching',
      'Match each English expression with its meaning.',
      '[
        {"kind":"left","items":["Good morning","Nice to meet you","See you later"]},
        {"kind":"right","items":["A friendly greeting used before noon","A polite phrase when meeting someone","A phrase used when saying goodbye for now"]}
      ]'::jsonb,
      'Think about when you use each expression.',
      '{"Good morning":"A friendly greeting used before noon","Nice to meet you":"A polite phrase when meeting someone","See you later":"A phrase used when saying goodbye for now"}',
      'Good morning is a morning greeting, Nice to meet you is used when meeting someone, and See you later is a casual goodbye.'
    ),
    (
      'basic-word-order',
      'sentence_order',
      'Arrange the words to make a correct sentence: “The student reads a book.”',
      '["a","reads","student","The","book"]'::jsonb,
      'Start with the subject, then add the verb and the rest of the sentence.',
      '["The","student","reads","a","book"]',
      'A basic English statement usually follows subject + verb + object: The student reads a book.'
    )
  ) as content(slug, exercise_type, prompt, options, hint, expected_answer, explanation)
    on content.slug = target.slug
  where not exists (
    select 1
    from public.lesson_exercises existing
    where existing.lesson_id = target.id
      and existing.exercise_type = content.exercise_type
  )
  returning id, exercise_type
)
insert into private.lesson_exercise_answers (exercise_id, expected_answer, explanation)
select
  id,
  to_jsonb(content.expected_answer),
  content.explanation
from new_exercises added
join (values
  (
    'matching',
    '{"Good morning":"A friendly greeting used before noon","Nice to meet you":"A polite phrase when meeting someone","See you later":"A phrase used when saying goodbye for now"}',
    'Good morning is a morning greeting, Nice to meet you is used when meeting someone, and See you later is a casual goodbye.'
  ),
  (
    'sentence_order',
    '["The","student","reads","a","book"]',
    'A basic English statement usually follows subject + verb + object: The student reads a book.'
  )
) as content(exercise_type, expected_answer, explanation)
  on content.exercise_type = added.exercise_type;
