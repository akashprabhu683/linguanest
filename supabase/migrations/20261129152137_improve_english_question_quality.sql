-- Improve English course question clarity and learner feedback.
-- Existing exercise IDs and learner progress remain unchanged.

begin;

-- Position 1: direct, topic-specific multiple-choice questions.
with question_updates(slug, prompt, options, answer, explanation, hint) as (
  values
    ('short-and-long-vowel-sounds', 'Which word has the long “ee” sound?', '["ship","sheep","sit","set"]'::jsonb, 'sheep', '“Sheep” has the long /iː/ sound. “Ship” and “sit” have a short /ɪ/ sound.', 'Say each word aloud. Listen for the long vowel in “sheep”.'),
    ('greetings-and-goodbyes', 'Which phrase is a greeting?', '["Hello","Goodbye","Thank you","Sorry"]'::jsonb, 'Hello', '“Hello” is used to greet someone. “Goodbye” is used when leaving.', 'A greeting is something you say when you meet someone.'),
    ('reading-a-short-profile', 'Maya is a student. What is Maya?', '["A student","A teacher","A doctor","A driver"]'::jsonb, 'A student', 'The sentence says directly that Maya is a student.', 'Find the sentence that tells you who Maya is.'),
    ('meeting-someone', 'What can you say when you meet someone for the first time?', '["Nice to meet you.","Good night.","See you later.","Goodbye."]'::jsonb, 'Nice to meet you.', '“Nice to meet you” is a polite phrase used when meeting someone for the first time.', 'Choose a phrase used at the start of a new meeting.'),
    ('the-verb-be', 'Choose the correct word: “She ___ happy.”', '["am","is","are","be"]'::jsonb, 'is', 'Use “is” with “he”, “she” and “it”. The correct sentence is “She is happy.”', '“She” takes “is”.'),
    ('basic-word-order', 'Which sentence has the correct word order?', '["I books read.","Read I books.","Books I reads.","I read books."]'::jsonb, 'I read books.', 'A simple English sentence usually follows subject + verb + object: “I” + “read” + “books”.', 'Look for subject first, then verb, then object.'),
    ('reading-a-daily-routine', 'Ravi wakes up at six. What time does he wake up?', '["Six o’clock","Seven o’clock","Eight o’clock","Nine o’clock"]'::jsonb, 'Six o’clock', 'The passage says Ravi wakes up at six.', 'Look for the time mentioned in the first sentence.'),
    ('asking-simple-questions', 'Which sentence is a correct yes/no question?', '["Do you study?","You do studies?","Does you study?","Do you studies?"]'::jsonb, 'Do you study?', 'Use “Do” + subject + base verb: “Do you study?”', 'After “do”, use the base form of the verb.'),
    ('asking-for-help', 'Which is a polite way to ask for help?', '["Could you help me, please?","Go and help me.","Help now.","You must help me."]'::jsonb, 'Could you help me, please?', '“Could you… please?” is a polite way to make a request.', 'Choose the sentence that sounds polite.'),
    ('introducing-yourself', 'Which sentence tells someone your name?', '["My name is Maya.","I am from Chennai.","Nice to meet you.","How are you?"]'::jsonb, 'My name is Maya.', '“My name is…” is a direct way to introduce your name.', 'Look for the sentence that gives a name.'),
    ('common-consonant-sounds', 'Which word begins with the /θ/ sound, as in “think”?', '["think","this","very","water"]'::jsonb, 'think', '“Think” begins with the voiceless /θ/ sound. “This” begins with /ð/.', 'The first sound in “think” is made with the tongue lightly between the teeth.'),
    ('subject-pronouns', 'Maya is my friend. Which pronoun can replace “Maya”?', '["She","He","It","They"]'::jsonb, 'She', 'Use “she” for one female person: “Maya is my friend. She is kind.”', 'Choose the pronoun used for one female person.'),
    ('shopping-basics', 'What can you ask to find the price of an item?', '["How much is this?","Where do you live?","What time is it?","How are you?"]'::jsonb, 'How much is this?', '“How much is this?” is used to ask the price of something.', 'Choose the question that asks about cost.'),
    ('reading-a-simple-notice', 'Which sentence tells the library opening time?', '["The library opens at nine.","The meeting is on Friday.","Bring your student ID.","The room is 204."]'::jsonb, 'The library opens at nine.', 'The sentence “The library opens at nine” gives the opening time.', 'Look for the sentence that contains a time.'),
    ('articles-a-an-the', 'Choose the correct article: “___ apple”.', '["a","an","the","no article"]'::jsonb, 'an', 'Use “an” before a vowel sound. “Apple” begins with a vowel sound.', 'Say “apple” aloud. Choose the article that sounds natural before it.'),
    ('everyday-objects', 'Which sentence names one object near the speaker?', '["This is a book.","Those are books.","These are keys.","That is a chair."]'::jsonb, 'This is a book.', '“This” points to one thing near the speaker.', '“This” means one thing close to you.'),
    ('making-negative-sentences', 'Choose the negative form of “I like tea.”', '["I do not like tea.","I not like tea.","I does not like tea.","I am not like tea."]'::jsonb, 'I do not like tea.', 'Use “do not” before the base verb with “I”: “I do not like tea.”', 'For “I” + a normal verb, use “do not”.'),
    ('word-stress', 'Which word has stress on the second syllable?', '["begin","table","teacher","happy"]'::jsonb, 'begin', 'The stress in “begin” is on the second syllable: be-GIN.', 'Say each word aloud and listen for the stronger syllable.'),
    ('reading-a-short-email', 'Which word tells you that an event happened in the past?', '["Yesterday","Tomorrow","Next week","Soon"]'::jsonb, 'Yesterday', '“Yesterday” refers to the day before today, so it signals the past.', 'Choose the time word that refers to the day before today.'),
    ('making-plans', 'Which sentence describes a future plan?', '["Tomorrow, I will study English.","Yesterday, I visited my friend.","I finished my work.","I am at home now."]'::jsonb, 'Tomorrow, I will study English.', '“Tomorrow” and “will” show that the study is planned for the future.', 'Look for a future time word and “will”.'),
    ('past-and-future-time-words', 'Which word refers to the day before today?', '["Yesterday","Tomorrow","Today","Next week"]'::jsonb, 'Yesterday', '“Yesterday” means the day before today.', 'Choose the word that refers to the past.'),
    ('past-simple-regular-verbs', 'What is the past form of “visit”?', '["visiting","visits","visited","visit"]'::jsonb, 'visited', 'Add “-ed” to the regular verb “visit” to form “visited”.', 'Regular past-tense verbs often end in “-ed”.'),
    ('-ed-endings', 'Which word has an “-ed” ending pronounced /ɪd/?', '["wanted","helped","watched","played"]'::jsonb, 'wanted', '“Wanted” ends in /ɪd/. The “-ed” ending adds an extra syllable after /t/ or /d/.', 'Listen for the word that has an extra syllable at the end.'),
    ('connecting-ideas-with-and-but-because', 'Which word introduces a reason?', '["because","but","and","or"]'::jsonb, 'because', '“Because” introduces the reason why something happens.', 'Choose the word that answers “why?”.')
)
update public.lesson_exercises e
set prompt=q.prompt, options=q.options, hint=q.hint
from public.lessons l, question_updates q
where e.lesson_id=l.id and l.slug=q.slug and l.language_code='en'
  and e.position=1 and e.exercise_type='multiple_choice';

with answer_updates(slug, answer, explanation) as (
  values
    ('short-and-long-vowel-sounds','sheep','“Sheep” has the long /iː/ vowel. “Ship” has a short /ɪ/ vowel.'),
    ('greetings-and-goodbyes','Hello','“Hello” is a greeting used when you meet someone.'),
    ('reading-a-short-profile','A student','The profile says: “Maya is a student.”'),
    ('meeting-someone','Nice to meet you.','This is a polite phrase for meeting someone for the first time.'),
    ('the-verb-be','is','Use “is” with “she”: “She is happy.”'),
    ('basic-word-order','I read books.','The correct order is subject + verb + object: I + read + books.'),
    ('reading-a-daily-routine','Six o’clock','The passage says Ravi wakes up at six.'),
    ('asking-simple-questions','Do you study?','Use “Do” + subject + base verb to ask this question.'),
    ('asking-for-help','Could you help me, please?','“Could you… please?” makes the request polite.'),
    ('introducing-yourself','My name is Maya.','Use “My name is…” to tell someone your name.'),
    ('common-consonant-sounds','think','“Think” begins with /θ/, made with the tongue lightly between the teeth.'),
    ('subject-pronouns','She','“She” replaces the name of one female person.'),
    ('shopping-basics','How much is this?','Use this question to ask the price of an item.'),
    ('reading-a-simple-notice','The library opens at nine.','This sentence gives the library opening time.'),
    ('articles-a-an-the','an','Use “an” before the vowel sound at the start of “apple”.'),
    ('everyday-objects','This is a book.','“This” points to one object near the speaker.'),
    ('making-negative-sentences','I do not like tea.','Use “do not” with “I” before the base verb “like”.'),
    ('word-stress','begin','The second syllable is stressed: be-GIN.'),
    ('reading-a-short-email','Yesterday','“Yesterday” refers to the day before today.'),
    ('making-plans','Tomorrow, I will study English.','“Tomorrow” and “will” show a future plan.'),
    ('past-and-future-time-words','Yesterday','“Yesterday” means the day before today.'),
    ('past-simple-regular-verbs','visited','The regular past form of “visit” is “visited”.'),
    ('-ed-endings','wanted','The “-ed” ending in “wanted” is pronounced /ɪd/ and adds a syllable.'),
    ('connecting-ideas-with-and-but-because','because','“Because” introduces a reason.')
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(q.answer), explanation=q.explanation
from public.lesson_exercises e, public.lessons l, answer_updates q
where a.exercise_id=e.id and e.lesson_id=l.id and l.slug=q.slug
  and l.language_code='en' and e.position=1;

-- Position 2: real fill-in-the-blank practice, not copying a complete example.
with blank_updates(slug, prompt, answer, explanation, hint) as (
  values
    ('short-and-long-vowel-sounds','Complete the word: sh__p (long “ee” sound).','ee','The word is “sheep”. The letters “ee” make the long /iː/ sound.','Think of the animal that says “baa”.'),
    ('greetings-and-goodbyes','Complete the morning greeting: “Good ____.”','morning','“Good morning” is a greeting used in the morning.','It is the time of day before afternoon.'),
    ('reading-a-short-profile','Maya is a ____.','student','The profile introduces Maya as a student.','This word describes a person who studies.'),
    ('meeting-someone','Complete the phrase: “Nice to ____ you.”','meet','“Nice to meet you” is said when you first meet someone.','Use the verb for seeing someone for the first time.'),
    ('the-verb-be','Complete: “She ____ happy.”','is','Use “is” with “she”.','Choose am, is or are.'),
    ('basic-word-order','Put the words in order: I / read / books.','I read books.','The sentence follows subject + verb + object.','Who does the action? Put that word first.'),
    ('reading-a-daily-routine','Ravi wakes up at ____.','six','The passage says Ravi wakes up at six.','The answer is a number word.'),
    ('asking-simple-questions','Complete the question: “____ you study?”','Do','Use “Do” to begin a present simple question with “you”.','The question uses the base verb “study”.'),
    ('asking-for-help','Complete the request: “Could you ____ me, please?”','help','“Could you help me, please?” is a polite request.','It is what you ask someone to do when you need support.'),
    ('introducing-yourself','Complete: “My ____ is Maya.”','name','“My name is Maya” tells someone your name.','It is the word people call you.'),
    ('common-consonant-sounds','The first two letters in “think” are ____.','th','“Th” represents the /θ/ sound in “think”.','The tongue touches lightly between the teeth.'),
    ('subject-pronouns','Maya is my friend. ____ is kind.','She','Use “she” to refer to Maya.','Choose the pronoun for one female person.'),
    ('shopping-basics','Complete the price question: “How ____ is this?”','much','“How much is this?” asks about the price.','This question asks about cost.'),
    ('reading-a-simple-notice','The library opens at ____.','nine','The notice says the library opens at nine.','Write the number word from the notice.'),
    ('articles-a-an-the','Complete: “____ apple”.','An','Use “an” before the vowel sound in “apple”.','The word begins with a vowel sound.'),
    ('everyday-objects','Complete: “This is a ____.”','book','The sentence names one everyday object.','You read this object.'),
    ('making-negative-sentences','Complete: “I ____ not like tea.”','do','Use “do not” to make this sentence negative.','The subject is “I”.'),
    ('word-stress','In “begin”, the stress is on the ____ syllable.','second','The word is pronounced be-GIN, with stress on the second syllable.','Say “be-GIN” aloud.'),
    ('reading-a-short-email','Yesterday, I ____ my friend.','visited','“Visited” is the past form used in the email example.','The base verb is “visit”.'),
    ('making-plans','Tomorrow, I ____ study English.','will','Use “will” to talk about a future plan.','It comes before the base verb “study”.'),
    ('past-and-future-time-words','____ means the day before today.','Yesterday','“Yesterday” refers to the previous day.','It is the opposite time reference of “tomorrow”.'),
    ('past-simple-regular-verbs','Yesterday, I ____ my friend.','visited','“Visited” is the past simple form of “visit”.','Add “-ed” to this regular verb.'),
    ('-ed-endings','The “-ed” in “wanted” is pronounced /____/.','id','“Wanted” ends with /ɪd/, which forms an extra syllable.','This ending sounds like “id”.'),
    ('connecting-ideas-with-and-but-because','I stayed home ____ it rained.','because','“Because” connects an action to its reason.','Ask yourself: why did I stay home?')
)
update public.lesson_exercises e
set prompt=q.prompt, hint=q.hint
from public.lessons l, blank_updates q
where e.lesson_id=l.id and l.slug=q.slug and l.language_code='en'
  and e.position=2 and e.exercise_type='fill_blank';

with blank_answers(slug, answer, explanation) as (
  values
    ('short-and-long-vowel-sounds','ee','“Sheep” is spelled s-h-e-e-p. The letters “ee” make the long /iː/ sound.'),
    ('greetings-and-goodbyes','morning','“Good morning” is the greeting used in the morning.'),
    ('reading-a-short-profile','student','The profile says Maya is a student.'),
    ('meeting-someone','meet','The complete phrase is “Nice to meet you.”'),
    ('the-verb-be','is','“She” takes “is”: “She is happy.”'),
    ('basic-word-order','I read books.','The correct sentence order is subject, verb, object.'),
    ('reading-a-daily-routine','six','Ravi wakes up at six.'),
    ('asking-simple-questions','Do','The question begins “Do you…” and uses the base verb.'),
    ('asking-for-help','help','The complete polite request is “Could you help me, please?”'),
    ('introducing-yourself','name','“My name is Maya” introduces a person’s name.'),
    ('common-consonant-sounds','th','The letters “th” represent the first sound in “think”.'),
    ('subject-pronouns','She','“She” is the subject pronoun for Maya.'),
    ('shopping-basics','much','The correct question is “How much is this?”'),
    ('reading-a-simple-notice','nine','The notice gives the opening time as nine.'),
    ('articles-a-an-the','An','Use “an” before the vowel sound in “apple”.'),
    ('everyday-objects','book','The complete sentence is “This is a book.”'),
    ('making-negative-sentences','do','The negative form is “I do not like tea.”'),
    ('word-stress','second','The stress in “begin” falls on the second syllable.'),
    ('reading-a-short-email','visited','The sentence uses the past form “visited”.'),
    ('making-plans','will','“Will” marks the future plan.'),
    ('past-and-future-time-words','Yesterday','“Yesterday” means the day before today.'),
    ('past-simple-regular-verbs','visited','The past simple form of “visit” is “visited”.'),
    ('-ed-endings','id','The “-ed” ending in “wanted” is pronounced /ɪd/.'),
    ('connecting-ideas-with-and-but-because','because','“Because” introduces the reason for staying home.')
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(q.answer), explanation=q.explanation
from public.lesson_exercises e, public.lessons l, blank_answers q
where a.exercise_id=e.id and e.lesson_id=l.id and l.slug=q.slug
  and l.language_code='en' and e.position=2;

-- Position 3: listening instructions now tell learners exactly what to do.
-- The audio player speaks the first lesson example; the first option is that example.
update public.lesson_exercises e
set prompt='Listen to the audio. Which phrase do you hear?',
    hint='Play the audio again. Listen carefully, then choose the phrase you heard.'
from public.lessons l
where e.lesson_id=l.id and l.language_code='en'
  and e.position=3 and e.exercise_type='listening';

update private.lesson_exercise_answers a
set explanation='Listen for the words in the audio. The correct phrase is: ' || (a.expected_answer #>> '{}') || '.'
from public.lesson_exercises e, public.lessons l
where a.exercise_id=e.id and e.lesson_id=l.id
  and l.language_code='en' and e.position=3 and e.exercise_type='listening';

-- Return the correct answer to the authenticated learner after each attempt.
drop function if exists public.submit_lesson_exercise(uuid, jsonb);

create function public.submit_lesson_exercise(p_exercise_id uuid, p_answer jsonb)
returns table(
  is_correct boolean,
  explanation text,
  completed_exercises integer,
  total_exercises integer,
  lesson_completed boolean,
  correct_answer jsonb
)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_lesson_id uuid;
  v_language_code text;
  v_exercise_type text;
  v_expected jsonb;
  v_explanation text;
  v_is_correct boolean;
  v_completed integer;
  v_total integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;

  select e.lesson_id,l.language_code,e.exercise_type,a.expected_answer,a.explanation
  into v_lesson_id,v_language_code,v_exercise_type,v_expected,v_explanation
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id=e.id
  where e.id=p_exercise_id and l.is_published=true;

  if not found then
    raise exception 'Exercise is unavailable' using errcode='22023';
  end if;

  if v_language_code <> 'en' and not exists(
    select 1 from public.user_languages ul
    where ul.user_id=v_user_id and ul.language_code=v_language_code and ul.is_active=true
  ) then
    raise exception 'Select this lesson language before submitting an answer' using errcode='42501';
  end if;

  if v_exercise_type in ('matching','sentence_order') then
    begin
      v_is_correct := (v_expected #>> '{}')::jsonb = p_answer;
    exception when others then
      raise exception 'The saved structured answer is invalid. Ask an administrator to review this exercise.' using errcode='22023';
    end;
  elsif jsonb_typeof(v_expected)='string' then
    v_is_correct := lower(btrim(v_expected #>> '{}'))=lower(btrim(coalesce(p_answer #>> '{}','')));
  else
    v_is_correct := v_expected=p_answer;
  end if;

  insert into public.lesson_attempts(user_id,exercise_id,submitted_answer,is_correct)
  values(v_user_id,p_exercise_id,coalesce(p_answer,'null'::jsonb),v_is_correct);

  if v_is_correct then
    perform private.award_learning_xp(v_user_id,v_language_code,'exercise',p_exercise_id,10);
  end if;

  select count(*) into v_total
  from public.lesson_exercises e where e.lesson_id=v_lesson_id;

  select count(distinct a.exercise_id)::integer into v_completed
  from public.lesson_attempts a
  join public.lesson_exercises e on e.id=a.exercise_id
  where a.user_id=v_user_id and a.is_correct=true and e.lesson_id=v_lesson_id;

  insert into public.lesson_progress(user_id,lesson_id,status,attempt_count,correct_exercises,completed_at,last_accessed_at)
  values(v_user_id,v_lesson_id,case when v_completed>=v_total then 'completed' else 'in_progress' end,1,v_completed,
    case when v_completed>=v_total then now() else null end,now())
  on conflict(user_id,lesson_id) do update set
    attempt_count=public.lesson_progress.attempt_count+1,
    correct_exercises=v_completed,
    status=case when v_completed>=v_total then 'completed' else 'in_progress' end,
    completed_at=case when v_completed>=v_total then coalesce(public.lesson_progress.completed_at,now()) else null end,
    last_accessed_at=now();

  if v_completed >= v_total then
    perform private.award_learning_xp(v_user_id,v_language_code,'lesson',v_lesson_id,25);
  end if;

  return query select v_is_correct,v_explanation,v_completed,v_total,(v_completed>=v_total),v_expected;
end;
$function$;

revoke all on function public.submit_lesson_exercise(uuid,jsonb) from public, anon;
grant execute on function public.submit_lesson_exercise(uuid,jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
