-- Improve the spread of matching and sentence-order practice in the default English course.
-- These exercises use the existing learner UI and private answer-key table.
-- Idempotent: never add a second exercise of the same type to a target lesson.

with content(slug, exercise_type, prompt, options, hint, expected_answer, explanation) as (
  values
    (
      'everyday-objects',
      'matching',
      'Match each everyday object with how it is commonly used.',
      '[{"kind":"left","items":["A key","A cup","A notebook"]},{"kind":"right","items":["Used to write notes","Used to open a lock","Used for drinking"]}]'::jsonb,
      'Think about the usual purpose of each object.',
      '{"A key":"Used to open a lock","A cup":"Used for drinking","A notebook":"Used to write notes"}'::jsonb,
      'A key opens a lock, a cup is used for drinking, and a notebook is used to write notes.'
    ),
    (
      'greetings-and-goodbyes',
      'matching',
      'Match each greeting or farewell with the situation.',
      '[{"kind":"left","items":["Good evening","Goodbye","How are you?"]},{"kind":"right","items":["A polite question about someone","A greeting used later in the day","A phrase used when leaving"]}]'::jsonb,
      'Identify whether the expression is a greeting, question, or farewell.',
      '{"Good evening":"A greeting used later in the day","Goodbye":"A phrase used when leaving","How are you?":"A polite question about someone"}'::jsonb,
      'Good evening is a greeting, Goodbye is used when leaving, and How are you? asks about someone.'
    ),
    (
      'subject-pronouns',
      'matching',
      'Match each subject pronoun with the noun or people it can replace.',
      '[{"kind":"left","items":["I","She","They"]},{"kind":"right","items":["One woman or girl","The speaker","Two or more people"]}]'::jsonb,
      'A subject pronoun takes the place of the subject noun.',
      '{"I":"The speaker","She":"One woman or girl","They":"Two or more people"}'::jsonb,
      'I refers to the speaker, She refers to one woman or girl, and They refers to two or more people.'
    ),
    (
      'asking-simple-questions',
      'sentence_order',
      'Arrange the words to make a correct question: “Where do you live?”',
      '["live?","Where","you","do"]'::jsonb,
      'Begin with the question word, followed by do and the subject.',
      '["Where","do","you","live?"]'::jsonb,
      'A simple present question with Where follows question word + do + subject + base verb.'
    ),
    (
      'making-negative-sentences',
      'sentence_order',
      'Arrange the words to make a correct negative sentence: “She does not work here.”',
      '["work","not","She","here.","does"]'::jsonb,
      'Use the subject, does not, and the base form of the verb.',
      '["She","does","not","work","here."]'::jsonb,
      'With she, he, or it, use does not followed by the base form of the verb.'
    ),
    (
      'making-plans',
      'sentence_order',
      'Arrange the words to make a natural plan: “We are meeting tomorrow.”',
      '["tomorrow.","meeting","We","are"]'::jsonb,
      'Start with the subject, then the correct form of be and the -ing verb.',
      '["We","are","meeting","tomorrow."]'::jsonb,
      'The present continuous can describe an arranged future plan: We are meeting tomorrow.'
    )
),
targets as (
  select l.id, l.slug, c.exercise_type, c.prompt, c.options, c.hint,
         c.expected_answer, c.explanation
  from content c
  join public.lessons l
    on l.slug = c.slug
   and l.language_code = 'en'
   and l.is_published = true
),
inserted as (
  insert into public.lesson_exercises (
    lesson_id, exercise_type, prompt, options, position, hint
  )
  select
    t.id,
    t.exercise_type,
    t.prompt,
    t.options,
    coalesce((
      select max(e.position) + 1
      from public.lesson_exercises e
      where e.lesson_id = t.id
    ), 1),
    t.hint
  from targets t
  where not exists (
    select 1
    from public.lesson_exercises existing
    where existing.lesson_id = t.id
      and existing.exercise_type = t.exercise_type
  )
  returning id, lesson_id
)
insert into private.lesson_exercise_answers (exercise_id, expected_answer, explanation)
select i.id, t.expected_answer, t.explanation
from inserted i
join targets t on t.id = i.lesson_id;
