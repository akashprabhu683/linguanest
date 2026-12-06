-- Give the 20 remaining two-exercise beginner lessons a third,
-- lesson-grounded exercise. Use matching for lessons with at least two
-- target/translation examples; use a pronunciation MCQ for French Bonjour.

with target_lessons as (
  select l.id as lesson_id,l.language_code,l.slug
  from public.lessons l
  where l.is_published
    and (
      (l.language_code='fr' and l.slug in ('a-short-introduction','at-the-cafe','greetings-and-goodbyes','pronounce-bonjour'))
      or (l.language_code='de' and l.slug in ('a-short-introduction','at-the-bakery','greetings-and-goodbyes','pronounce-danke'))
      or (l.language_code='es' and l.slug in ('a-short-introduction','at-the-cafe','greetings-and-goodbyes','pronounce-gracias'))
      or (l.language_code='ja' and l.slug in ('a-short-introduction','at-the-cafe','greetings-and-goodbyes','pronouncing-arigatou'))
      or (l.language_code='ko' and l.slug in ('a-short-introduction','at-the-cafe','greetings-and-goodbyes','pronouncing-gamsahamnida'))
    )
),
example_pairs as (
  select t.lesson_id,t.language_code,t.slug,
    jsonb_agg(to_jsonb(btrim(ex->>'target') || '::' || btrim(ex->>'translation')) order by sec_ord,ex_ord) as options,
    jsonb_object_agg(btrim(ex->>'target'),btrim(ex->>'translation')) as expected_answer,
    count(*) as pair_count
  from target_lessons t
  join public.lessons l on l.id=t.lesson_id
  cross join lateral jsonb_array_elements(coalesce(l.content->'sections','[]'::jsonb)) with ordinality sec(section,sec_ord)
  cross join lateral jsonb_array_elements(coalesce(sec.section->'examples','[]'::jsonb)) with ordinality ex_rows(ex,ex_ord)
  where nullif(btrim(ex_rows.ex->>'target'),'') is not null
    and nullif(btrim(ex_rows.ex->>'translation'),'') is not null
  group by t.lesson_id,t.language_code,t.slug
  having count(*)>=2
),
matching_payload as (
  select lesson_id,'matching'::text as exercise_type,
    'Match each target-language expression with its English meaning.'::text as prompt,
    options,
    expected_answer,
    'Use the lesson examples to connect each expression with its meaning.'::text as hint,
    'Each target-language expression is paired with its corresponding English meaning.'::text as explanation
  from example_pairs
),
french_pronunciation_payload as (
  select lesson_id,'multiple_choice'::text as exercise_type,
    'Which pronunciation guide best matches Bonjour?'::text as prompt,
    jsonb_build_array('bohn-zhoor','bon-jore','bohn-jore') as options,
    to_jsonb('bohn-zhoor'::text) as expected_answer,
    'The n helps create a nasal vowel; it is not pronounced as a separate English n.'::text as hint,
    'Bonjour is pronounced approximately bohn-zhoor.'::text as explanation
  from target_lessons
  where language_code='fr' and slug='pronounce-bonjour'
),
payload as (
  select * from matching_payload
  union all
  select * from french_pronunciation_payload
),
ranked_payload as (
  select p.*,coalesce((select max(e.position) from public.lesson_exercises e where e.lesson_id=p.lesson_id),0)+1 as next_position
  from payload p
),
inserted as (
  insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
  select lesson_id,exercise_type,prompt,options,next_position,hint
  from ranked_payload
  returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,p.expected_answer,p.explanation
from inserted i
join ranked_payload p on p.lesson_id=i.lesson_id;
