begin;

-- Keep the prompt, accepted answer and feedback aligned for the affected Foundation exercises.
with prompt_fixes(slug, position, prompt) as (
  values
    ('fr-foundation-first-words-lesson', 2, 'Type the French word for: Thank you.'),
    ('de-foundation-first-words-lesson', 2, 'Type the German word for: Yes.'),
    ('es-foundation-vowels-lesson', 2, 'Type the number of main Spanish vowel sounds.'),
    ('es-foundation-first-words-lesson', 2, 'Type the Spanish word for: Hello.'),
    ('zh-foundation-first-words-lesson', 2, 'Type the Mandarin expression for: Thank you.'),
    ('ar-foundation-first-words-lesson', 2, 'Type the Arabic word for: Yes.')
)
update public.lesson_exercises e
set prompt = f.prompt
from public.lessons l
join prompt_fixes f on f.slug = l.slug
where e.lesson_id = l.id
  and e.position = f.position;

-- Spanish vowel listening should practise a Spanish vowel, not English number words.
update public.lesson_exercises e
set options = jsonb_build_array('a', 'e', 'i', 'o'),
    hint = 'Listen for the Spanish vowel a. Spanish vowels are pronounced consistently: a, e, i, o and u.'
from public.lessons l
where e.lesson_id = l.id
  and l.slug = 'es-foundation-vowels-lesson'
  and e.position = 3
  and e.exercise_type = 'listening';

update private.lesson_exercise_answers a
set expected_answer = to_jsonb('a'::text),
    explanation = 'The Spanish vowel a has a clear /a/ sound, as in casa.'
from public.lesson_exercises e
join public.lessons l on l.id = e.lesson_id
where a.exercise_id = e.id
  and l.slug = 'es-foundation-vowels-lesson'
  and e.position = 3
  and e.exercise_type = 'listening';

commit;
