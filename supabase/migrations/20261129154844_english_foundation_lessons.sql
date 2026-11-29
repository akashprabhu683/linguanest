-- English Foundations: first literacy modules and protected practice.
-- Additive seed. Existing English lessons, exercises and progress are not modified.

begin;

update public.curriculum_stages
set status = 'available', updated_at = now()
where stage_code = 'foundations';

update public.curriculum_language_stages
set status = 'available'
where language_code = 'en' and stage_code = 'foundations';

with module_seed(module_code, title, description, sort_order, outcomes) as (
  values
    ('en-foundation-alphabet', 'The English alphabet', 'Recognise all 26 letters in uppercase and lowercase forms.', 1,
      '["Recognise uppercase letters A–Z","Match uppercase and lowercase forms","Name letters in the alphabet"]'::jsonb),
    ('en-foundation-vowels', 'Vowels and consonants', 'Identify the five vowel letters and distinguish them from consonants.', 2,
      '["Identify A, E, I, O and U as vowel letters","Recognise consonant letters","Classify letters in simple words"]'::jsonb),
    ('en-foundation-letter-sounds', 'First letter sounds', 'Connect common beginning sounds with the letters and words that represent them.', 3,
      '["Recognise common initial consonant sounds","Match a sound with its letter","Identify the first sound in familiar words"]'::jsonb),
    ('en-foundation-blending', 'Blend sounds into words', 'Join simple sounds to read short consonant-vowel-consonant words.', 4,
      '["Blend three sounds in sequence","Read simple CVC words","Identify the sounds in a short word"]'::jsonb),
    ('en-foundation-first-words', 'Read and spell first words', 'Read, understand and spell a small set of useful beginner words.', 5,
      '["Read familiar short words","Connect words with simple meanings","Spell short words from sound or context"]'::jsonb)
)
insert into public.curriculum_modules
(language_code, stage_code, module_code, title, description, learning_outcomes, content_outline, sort_order, status)
select 'en', 'foundations', module_code, title, description, outcomes,
       jsonb_build_object('lesson_count', 1, 'practice_types', jsonb_build_array('multiple_choice','fill_blank','listening')),
       sort_order, 'available'
from module_seed
on conflict (language_code, module_code) do update
set title = excluded.title,
    description = excluded.description,
    learning_outcomes = excluded.learning_outcomes,
    content_outline = excluded.content_outline,
    sort_order = excluded.sort_order,
    status = 'available',
    updated_at = now();

with lesson_seed(module_code, category_code, slug, title, summary, minutes, sort_order, sections) as (
  values
    ('en-foundation-alphabet', 'vocabulary', 'foundation-english-alphabet',
     'Meet the English alphabet', 'Learn the 26 English letters and recognise their uppercase and lowercase forms.', 8, 101,
     jsonb_build_array(
       jsonb_build_object('heading','There are 26 letters','body','The English alphabet has 26 letters. They are written in a fixed order, from A to Z. Each letter has an uppercase form and a lowercase form.'),
       jsonb_build_object('heading','Uppercase and lowercase','body','Uppercase letters are often used at the beginning of names and sentences. Lowercase letters are used in most other places. Match each uppercase letter with its lowercase partner.','examples',
         jsonb_build_array(
           jsonb_build_object('target','A a','translation','Uppercase A and lowercase a'),
           jsonb_build_object('target','B b','translation','Uppercase B and lowercase b'),
           jsonb_build_object('target','C c','translation','Uppercase C and lowercase c'),
           jsonb_build_object('target','D d','translation','Uppercase D and lowercase d')
         )),
       jsonb_build_object('heading','Read the alphabet in order','body','The alphabet continues from A, B, C and D through to W, X, Y and Z. Practise saying the letters slowly and pointing to each one.')
     )),
    ('en-foundation-vowels', 'grammar', 'foundation-vowels-and-consonants',
     'Vowels and consonants', 'Learn the five vowel letters and understand what consonants are.', 7, 102,
     jsonb_build_array(
       jsonb_build_object('heading','The five vowel letters','body','The five vowel letters are A, E, I, O and U. A vowel sound is made with an open flow of air through the mouth. The letter Y can also represent a vowel sound in some words.'),
       jsonb_build_object('heading','What are consonants?','body','The other 21 letters are consonants. Consonant sounds are made by blocking or narrowing the airflow with the lips, teeth or tongue.'),
       jsonb_build_object('heading','Find vowels in words','body','Look at the letters in each word. In “cat”, A is the vowel. In “bed”, E is the vowel. In “sun”, U is the vowel.','examples',
         jsonb_build_array(
           jsonb_build_object('target','A E I O U','translation','The five vowel letters'),
           jsonb_build_object('target','cat','translation','A is the vowel'),
           jsonb_build_object('target','bed','translation','E is the vowel'),
           jsonb_build_object('target','sun','translation','U is the vowel')
         ))
     )),
    ('en-foundation-letter-sounds', 'pronunciation', 'foundation-first-letter-sounds',
     'First letter sounds', 'Connect common beginning sounds with familiar English words.', 8, 101,
     jsonb_build_array(
       jsonb_build_object('heading','Letters represent sounds','body','A letter is a written symbol. A sound is what you hear when someone speaks. English spelling is not always one letter for one sound, but many beginner words have useful, regular sound patterns.'),
       jsonb_build_object('heading','Listen to the first sound','body','Say each word slowly. Notice the sound at the beginning: moon starts with /m/, sun starts with /s/, and fish starts with /f/.'),
       jsonb_build_object('heading','Match sound and letter','body','The first sound in “moon” is /m/, written with M. The first sound in “sun” is /s/, written with S. The first sound in “fish” is /f/, written with F.','examples',
         jsonb_build_array(
           jsonb_build_object('target','moon','translation','Begins with the /m/ sound'),
           jsonb_build_object('target','sun','translation','Begins with the /s/ sound'),
           jsonb_build_object('target','fish','translation','Begins with the /f/ sound')
         ))
     )),
    ('en-foundation-blending', 'sentence-formation', 'foundation-blend-sounds-into-words',
     'Blend sounds into words', 'Join three simple sounds to read short English words.', 8, 101,
     jsonb_build_array(
       jsonb_build_object('heading','Say each sound','body','A short word can contain three sounds. Say each sound clearly and in order. Do not add a long pause between the sounds.'),
       jsonb_build_object('heading','Blend the sounds','body','The sounds /c/ /a/ /t/ join to make “cat”. The sounds /d/ /o/ /g/ join to make “dog”. This skill is called blending.'),
       jsonb_build_object('heading','Read the whole word','body','Move from saying separate sounds to saying the whole word smoothly. Practise with map, sun, pen and cup.','examples',
         jsonb_build_array(
           jsonb_build_object('target','cat','translation','/c/ + /a/ + /t/'),
           jsonb_build_object('target','dog','translation','/d/ + /o/ + /g/'),
           jsonb_build_object('target','map','translation','/m/ + /a/ + /p/')
         ))
     )),
    ('en-foundation-first-words', 'reading-comprehension', 'foundation-read-and-spell-first-words',
     'Read and spell first words', 'Read familiar short words, understand what they mean and practise spelling them.', 8, 101,
     jsonb_build_array(
       jsonb_build_object('heading','Read familiar words','body','A word is a group of letters that carries meaning. Read each word from left to right. Say the word aloud, then think about what it means.'),
       jsonb_build_object('heading','Connect words with meaning','body','“Cat” names an animal. “Book” names something you read. “Cup” is used for drinking. “Pen” is used for writing.'),
       jsonb_build_object('heading','Spell carefully','body','Look at the letters in a word, say its sounds and write the letters in the same order. Check the spelling after you finish.','examples',
         jsonb_build_array(
           jsonb_build_object('target','cat','translation','An animal'),
           jsonb_build_object('target','book','translation','Something you read'),
           jsonb_build_object('target','cup','translation','Something used for drinking'),
           jsonb_build_object('target','pen','translation','Something used for writing')
         ))
     ))
),
inserted_lessons as (
  insert into public.lessons
    (language_code, category_code, slug, level, title, summary, estimated_minutes, sort_order, is_published, content)
  select 'en', category_code, slug, 'beginner', title, summary, minutes, sort_order, true,
         jsonb_build_object('sections', sections)
  from lesson_seed
  on conflict (language_code, slug) do update
  set category_code = excluded.category_code,
      level = excluded.level,
      title = excluded.title,
      summary = excluded.summary,
      estimated_minutes = excluded.estimated_minutes,
      sort_order = excluded.sort_order,
      is_published = true,
      content = excluded.content,
      updated_at = now()
  returning id, slug
)
insert into public.curriculum_module_lessons(module_id, lesson_id, sort_order, is_required)
select cm.id, l.id, 1, true
from inserted_lessons l
join public.curriculum_modules cm
  on cm.language_code = 'en' and cm.module_code = (
    case l.slug
      when 'foundation-english-alphabet' then 'en-foundation-alphabet'
      when 'foundation-vowels-and-consonants' then 'en-foundation-vowels'
      when 'foundation-first-letter-sounds' then 'en-foundation-letter-sounds'
      when 'foundation-blend-sounds-into-words' then 'en-foundation-blending'
      when 'foundation-read-and-spell-first-words' then 'en-foundation-first-words'
    end
  )
on conflict (lesson_id) do update
set module_id = excluded.module_id, sort_order = excluded.sort_order, is_required = excluded.is_required;

with exercise_seed(slug, position, exercise_type, prompt, options, answer, explanation, hint) as (
  values
    ('foundation-english-alphabet', 1, 'multiple_choice', 'Which lowercase letter matches uppercase B?', '["d","b","p","q"]'::jsonb, to_jsonb('b'::text), 'Uppercase B and lowercase b are the two forms of the same letter.', 'Look for the lowercase letter with one tall line and one rounded part.'),
    ('foundation-english-alphabet', 2, 'fill_blank', 'Type the lowercase form of A.', '[]'::jsonb, to_jsonb('a'::text), 'The lowercase form of A is a.', 'It is the first letter of the alphabet.'),
    ('foundation-english-alphabet', 3, 'listening', 'Listen to the letter name. Which letter do you hear?', '["A","E","I","O"]'::jsonb, to_jsonb('A'::text), 'The audio says the letter A.', 'Play the sound again and choose the letter name you hear.'),
    ('foundation-vowels-and-consonants', 1, 'multiple_choice', 'Which one is a vowel letter?', '["B","E","T","M"]'::jsonb, to_jsonb('E'::text), 'E is one of the five vowel letters: A, E, I, O and U.', 'Remember the five vowel letters: A, E, I, O and U.'),
    ('foundation-vowels-and-consonants', 2, 'fill_blank', 'Complete the vowel group: A, E, I, O, ___.', '[]'::jsonb, to_jsonb('U'::text), 'U is the fifth vowel letter.', 'Which vowel comes after O in the group?'),
    ('foundation-vowels-and-consonants', 3, 'listening', 'Listen to the letter name. Which vowel do you hear?', '["A","E","I","O"]'::jsonb, to_jsonb('E'::text), 'The audio says the letter E, which is a vowel.', 'Play the sound again. Listen for the letter name.'),
    ('foundation-first-letter-sounds', 1, 'multiple_choice', 'Which letter represents the first sound in “moon”?', '["m","n","s","t"]'::jsonb, to_jsonb('m'::text), 'Moon begins with the /m/ sound, written with the letter M.', 'Say “moon” slowly and listen to its first sound.'),
    ('foundation-first-letter-sounds', 2, 'fill_blank', 'The first sound in “sun” is /s/. Type the letter.', '[]'::jsonb, to_jsonb('s'::text), 'The /s/ sound at the beginning of sun is written with S.', 'It is the first letter in the word “sun”.'),
    ('foundation-first-letter-sounds', 3, 'listening', 'Listen to the word. Which word do you hear?', '["moon","sun","fish","van"]'::jsonb, to_jsonb('sun'::text), 'The audio says “sun”. It begins with the /s/ sound.', 'Play the word again and listen to its beginning.'),
    ('foundation-blend-sounds-into-words', 1, 'multiple_choice', 'Which word is made by blending /c/ /a/ /t/?', '["cap","cat","cot","cut"]'::jsonb, to_jsonb('cat'::text), 'The three sounds /c/, /a/ and /t/ blend to make cat.', 'Say each sound in order, then join them.'),
    ('foundation-blend-sounds-into-words', 2, 'fill_blank', 'Complete the word: /d/ /o/ /g/ = ___.', '[]'::jsonb, to_jsonb('dog'::text), 'The sounds /d/, /o/ and /g/ blend to make dog.', 'Join the three sounds without adding extra sounds.'),
    ('foundation-blend-sounds-into-words', 3, 'listening', 'Listen to the word. Which word do you hear?', '["map","mat","mop","man"]'::jsonb, to_jsonb('map'::text), 'The audio says “map”. Listen for the final /p/ sound.', 'Play the word again. Pay attention to its final sound.'),
    ('foundation-read-and-spell-first-words', 1, 'multiple_choice', 'Which word names an animal?', '["pen","cup","cat","book"]'::jsonb, to_jsonb('cat'::text), 'Cat is the name of an animal. The other words name objects.', 'Choose the word for a living animal.'),
    ('foundation-read-and-spell-first-words', 2, 'fill_blank', 'Complete the sentence: “I read a ___.”', '[]'::jsonb, to_jsonb('book'::text), 'Book completes the sentence: “I read a book.”', 'Choose something that people read.'),
    ('foundation-read-and-spell-first-words', 3, 'listening', 'Listen to the word. Which word do you hear?', '["ball","book","fish","tree"]'::jsonb, to_jsonb('book'::text), 'The audio says “book”. A book is something you read.', 'Play the word again and choose the matching word.')
),
saved_exercises as (
  insert into public.lesson_exercises(lesson_id, exercise_type, prompt, options, position, hint)
  select l.id, e.exercise_type, e.prompt, e.options, e.position, e.hint
  from exercise_seed e
  join public.lessons l on l.language_code='en' and l.slug=e.slug
  on conflict (lesson_id, position) do update
  set exercise_type=excluded.exercise_type,
      prompt=excluded.prompt,
      options=excluded.options,
      hint=excluded.hint
  returning id, lesson_id, position
)
insert into private.lesson_exercise_answers(exercise_id, expected_answer, explanation)
select se.id, e.answer, e.explanation
from saved_exercises se
join public.lessons l on l.id=se.lesson_id
join exercise_seed e on e.slug=l.slug and e.position=se.position
on conflict (exercise_id) do update
set expected_answer=excluded.expected_answer, explanation=excluded.explanation;

notify pgrst, 'reload schema';
commit;