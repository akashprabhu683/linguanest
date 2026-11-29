-- Phase 19A: English as a permanent default learning course.
-- English is always available; the existing single active additional-language enrolment remains independent.

insert into public.languages(code,name,native_name,is_active,sort_order)
values ('en','English','English',true,10)
on conflict (code) do update set name=excluded.name,native_name=excluded.native_name,is_active=true;

-- Permit one permanent English enrolment plus at most one active additional language.
drop index if exists public.user_languages_one_active_per_user;
create unique index user_languages_one_active_per_user
  on public.user_languages(user_id)
  where is_active and language_code <> 'en';

insert into public.user_languages(user_id,language_code,is_active)
select u.id,'en',true from auth.users u
on conflict do nothing;

-- New accounts receive the permanent English course automatically.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id,nullif(trim(new.raw_user_meta_data ->> 'display_name'),''));
  insert into public.user_roles(user_id,role) values(new.id,'learner');
  insert into public.user_languages(user_id,language_code,is_active)
  values(new.id,'en',true);
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public,anon,authenticated;


-- Keep English permanent while switching only the one additional language.
create or replace function public.switch_learning_language(p_language_code text)
returns setof public.user_languages
language plpgsql
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_enrolment public.user_languages;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if p_language_code = 'en' then
    raise exception 'English is your default course and cannot be switched here.' using errcode='22023';
  end if;
  if not exists(select 1 from public.languages l where l.code=p_language_code and l.is_active=true and l.code <> 'en') then
    raise exception 'Language is unavailable' using errcode='22023';
  end if;
  select * into v_enrolment
  from public.user_languages ul
  where ul.user_id=v_user_id and ul.is_active=true and ul.language_code <> 'en'
  for update;
  if found and v_enrolment.language_code=p_language_code then
    return next v_enrolment;
    return;
  end if;
  update public.user_languages
    set is_active=false,deactivated_at=now()
    where user_id=v_user_id and is_active=true and language_code <> 'en';
  insert into public.user_languages(user_id,language_code)
    values(v_user_id,p_language_code)
    returning * into v_enrolment;
  return next v_enrolment;
end;
$function$;
revoke all on function public.switch_learning_language(text) from public,anon,authenticated;
grant execute on function public.switch_learning_language(text) to authenticated;



with lesson_seed(category_code,slug,title,summary,body,sort_order,level,examples) as (
 values
 ('vocabulary','greetings-and-goodbyes','Greetings and goodbyes','Use common greetings and polite farewells.','Learn hello, good morning, good evening and goodbye. Notice when formal and informal expressions are appropriate.',1,'beginner', '["Hello","Good morning","Good evening","Goodbye"]'::jsonb),
('vocabulary','introducing-yourself','Introducing yourself','Share your name, hometown and basic personal details.','Use short expressions to introduce yourself and ask another person’s name.',2,'beginner', '["My name is Maya.","I am from Chennai.","Nice to meet you.","What is your name?"]'::jsonb),
('vocabulary','everyday-objects','Everyday objects','Name common objects used at home and in class.','Learn everyday nouns and use a simple sentence to identify an object.',3,'beginner', '["This is a book.","That is a pen.","It is a chair.","These are keys."]'::jsonb),
('grammar','the-verb-be','The verb be','Use am, is and are in simple present sentences.','The verb be changes according to the subject: I am, he or she is, and you or they are.',1,'beginner', '["I am a student.","She is happy.","They are ready.","We are friends."]'::jsonb),
('grammar','subject-pronouns','Subject pronouns','Choose I, you, he, she, it, we and they.','Subject pronouns replace names and noun phrases before a verb.',2,'beginner', '["He is my brother.","They are at home.","It is a small bag.","We are learners."]'::jsonb),
('grammar','articles-a-an-the','Articles a, an and the','Use basic English articles before nouns.','Use a before a consonant sound, an before a vowel sound, and the for a specific item.',3,'beginner', '["a book","an apple","the teacher","a university"]'::jsonb),
('sentence-formation','basic-word-order','Basic word order','Build simple subject–verb–object sentences.','A common English sentence order is subject, verb, then object.',1,'beginner', '["I read books.","She drinks water.","They play football.","We learn English."]'::jsonb),
('sentence-formation','asking-simple-questions','Asking simple questions','Form questions with do, does and be.','Put do or does before the subject for many present-simple questions.',2,'beginner', '["Do you study?","Does he work?","Are they ready?","Is she here?"]'::jsonb),
('sentence-formation','making-negative-sentences','Making negative sentences','Use not and don’t to express negative ideas.','Use do not or does not with most present-simple verbs; use not after forms of be.',3,'beginner', '["I do not smoke.","She does not drive.","He is not tired.","They are not late."]'::jsonb),
('pronunciation','short-and-long-vowel-sounds','Short and long vowel sounds','Notice common short and long vowel contrasts.','Vowel length can change meaning. Compare ship and sheep, and sit and seat.',1,'beginner', '["ship","sheep","sit","seat"]'::jsonb),
('pronunciation','common-consonant-sounds','Common consonant sounds','Practise clear consonant sounds in everyday words.','Listen for the first and final consonant sounds in familiar words.',2,'beginner', '["think","this","very","water"]'::jsonb),
('pronunciation','word-stress','Word stress','Recognise the stressed syllable in common words.','English words have stressed syllables. Say the stressed part more clearly.',3,'beginner', '["TAble","beGIN","TEAcher","aBOUT"]'::jsonb),
('reading-comprehension','reading-a-short-profile','Reading a short profile','Find key details in a short personal introduction.','Read for names, places, occupations and other factual details.',1,'beginner', '["Maya is a student.","She lives in Chennai.","She studies computer science.","She likes reading."]'::jsonb),
('reading-comprehension','reading-a-daily-routine','Reading a daily routine','Understand the order of everyday activities.','Notice time expressions and sequence words such as first, then and after that.',2,'beginner', '["Ravi wakes up at six.","He has breakfast at seven.","He travels to college.","He studies in the afternoon."]'::jsonb),
('reading-comprehension','reading-a-simple-notice','Reading a simple notice','Identify dates, times and instructions in a notice.','Look for the event, date, time and place to understand a short notice.',3,'beginner', '["The library opens at nine.","The meeting is on Friday.","Bring your student ID.","The room is 204."]'::jsonb),
('everyday-conversations','meeting-someone','Meeting someone','Start and continue a polite first conversation.','Greet someone, introduce yourself and ask a simple follow-up question.',1,'beginner', '["Hello, I am Arun.","What is your name?","Nice to meet you.","Where are you from?"]'::jsonb),
('everyday-conversations','asking-for-help','Asking for help','Ask for assistance politely.','Use Could you…? and Can you…? to make polite requests.',2,'beginner', '["Could you help me, please?","Can you repeat that?","I do not understand.","Thank you for your help."]'::jsonb),
('everyday-conversations','shopping-basics','Shopping basics','Ask about prices and make a simple purchase.','Use How much is…? and I would like… when shopping.',3,'beginner', '["How much is this?","I would like this one.","Do you have a smaller size?","Can I pay by cash?"]'::jsonb),
('vocabulary','past-and-future-time-words','Time words for past and future','Use time expressions to talk about when things happen.','Yesterday, last week and ago refer to the past. Tomorrow, next week and soon refer to the future.',4,'elementary', '["Yesterday, I visited my friend.","Tomorrow, I will study English.","I finished my work.","We can make a plan."]'::jsonb),
('grammar','past-simple-regular-verbs','Past simple regular verbs','Describe completed actions with regular past-tense verbs.','Add -ed to many regular verbs to form the past simple. Watch spelling and pronunciation.',4,'elementary', '["Yesterday, I visited my friend.","Tomorrow, I will study English.","I finished my work.","We can make a plan."]'::jsonb),
('sentence-formation','connecting-ideas-with-and-but-because','Connecting ideas','Join related ideas using and, but and because.','Use and to add information, but to contrast, and because to give a reason.',4,'elementary', '["Yesterday, I visited my friend.","Tomorrow, I will study English.","I finished my work.","We can make a plan."]'::jsonb),
('pronunciation','-ed-endings','Pronouncing -ed endings','Recognise the three common pronunciations of regular past-tense -ed.','The ending is commonly pronounced /t/, /d/ or /ɪd/, depending on the final sound.',4,'elementary', '["Yesterday, I visited my friend.","Tomorrow, I will study English.","I finished my work.","We can make a plan."]'::jsonb),
('reading-comprehension','reading-a-short-email','Reading a short email','Identify purpose, requests and important details in an email.','Read the subject and opening first, then identify the sender’s purpose and any requested action.',4,'elementary', '["Yesterday, I visited my friend.","Tomorrow, I will study English.","I finished my work.","We can make a plan."]'::jsonb),
('everyday-conversations','making-plans','Making plans','Suggest a plan, agree or politely suggest another time.','Use Would you like to…? to invite someone and That sounds good to respond positively.',4,'elementary', '["Yesterday, I visited my friend.","Tomorrow, I will study English.","I finished my work.","We can make a plan."]'::jsonb)
)
insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
select 'en',category_code,slug,level,title,summary,7,sort_order,true,
 jsonb_build_object('sections',jsonb_build_array(
  jsonb_build_object('heading','Learn the idea','body',body),
  jsonb_build_object('heading','Examples','body','Read each example aloud and notice how it is used.','examples',
   (select jsonb_agg(jsonb_build_object('target',e.value,'translation',e.value)) from jsonb_array_elements_text(examples) e))
 ))
from lesson_seed
on conflict(language_code,slug) do update set
 title=excluded.title,summary=excluded.summary,level=excluded.level,
 content=excluded.content,is_published=true,updated_at=now();

-- Three protected practice questions per lesson. English course answers remain private.
with lesson_map as (
 select id,slug,title,category_code from public.lessons where language_code='en'
),
exercise_seed(slug,position,exercise_type,prompt,options,answer,explanation,hint) as (
 select 'greetings-and-goodbyes'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Greetings and goodbyes'::text,
  jsonb_build_array('Hello','Good morning','Good evening','Goodbye'),to_jsonb('Hello'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'introducing-yourself'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Introducing yourself'::text,
  jsonb_build_array('My name is Maya.','I am from Chennai.','Nice to meet you.','What is your name?'),to_jsonb('My name is Maya.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'everyday-objects'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Everyday objects'::text,
  jsonb_build_array('This is a book.','That is a pen.','It is a chair.','These are keys.'),to_jsonb('This is a book.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'the-verb-be'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: The verb be'::text,
  jsonb_build_array('I am a student.','She is happy.','They are ready.','We are friends.'),to_jsonb('I am a student.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'subject-pronouns'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Subject pronouns'::text,
  jsonb_build_array('He is my brother.','They are at home.','It is a small bag.','We are learners.'),to_jsonb('He is my brother.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'articles-a-an-the'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Articles a, an and the'::text,
  jsonb_build_array('a book','an apple','the teacher','a university'),to_jsonb('a book'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'basic-word-order'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Basic word order'::text,
  jsonb_build_array('I read books.','She drinks water.','They play football.','We learn English.'),to_jsonb('I read books.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'asking-simple-questions'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Asking simple questions'::text,
  jsonb_build_array('Do you study?','Does he work?','Are they ready?','Is she here?'),to_jsonb('Do you study?'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'making-negative-sentences'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Making negative sentences'::text,
  jsonb_build_array('I do not smoke.','She does not drive.','He is not tired.','They are not late.'),to_jsonb('I do not smoke.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'short-and-long-vowel-sounds'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Short and long vowel sounds'::text,
  jsonb_build_array('ship','sheep','sit','seat'),to_jsonb('ship'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'common-consonant-sounds'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Common consonant sounds'::text,
  jsonb_build_array('think','this','very','water'),to_jsonb('think'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'word-stress'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Word stress'::text,
  jsonb_build_array('TAble','beGIN','TEAcher','aBOUT'),to_jsonb('TAble'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'reading-a-short-profile'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Reading a short profile'::text,
  jsonb_build_array('Maya is a student.','She lives in Chennai.','She studies computer science.','She likes reading.'),to_jsonb('Maya is a student.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'reading-a-daily-routine'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Reading a daily routine'::text,
  jsonb_build_array('Ravi wakes up at six.','He has breakfast at seven.','He travels to college.','He studies in the afternoon.'),to_jsonb('Ravi wakes up at six.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'reading-a-simple-notice'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Reading a simple notice'::text,
  jsonb_build_array('The library opens at nine.','The meeting is on Friday.','Bring your student ID.','The room is 204.'),to_jsonb('The library opens at nine.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'meeting-someone'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Meeting someone'::text,
  jsonb_build_array('Hello, I am Arun.','What is your name?','Nice to meet you.','Where are you from?'),to_jsonb('Hello, I am Arun.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'asking-for-help'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Asking for help'::text,
  jsonb_build_array('Could you help me, please?','Can you repeat that?','I do not understand.','Thank you for your help.'),to_jsonb('Could you help me, please?'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'shopping-basics'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Shopping basics'::text,
  jsonb_build_array('How much is this?','I would like this one.','Do you have a smaller size?','Can I pay by cash?'),to_jsonb('How much is this?'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'past-and-future-time-words'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Time words for past and future'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.','We can make a plan.'),to_jsonb('Yesterday, I visited my friend.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'past-simple-regular-verbs'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Past simple regular verbs'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.','We can make a plan.'),to_jsonb('Yesterday, I visited my friend.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'connecting-ideas-with-and-but-because'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Connecting ideas'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.','We can make a plan.'),to_jsonb('Yesterday, I visited my friend.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select '-ed-endings'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Pronouncing -ed endings'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.','We can make a plan.'),to_jsonb('Yesterday, I visited my friend.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'reading-a-short-email'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Reading a short email'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.','We can make a plan.'),to_jsonb('Yesterday, I visited my friend.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'making-plans'::text,1::smallint,'multiple_choice'::text,'Choose the correct example for: Making plans'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.','We can make a plan.'),to_jsonb('Yesterday, I visited my friend.'::text),'The first example is the intended answer for this practice item.','Review the lesson examples.'
 union all
 select 'greetings-and-goodbyes'::text,2::smallint,'fill_blank'::text,'Complete this example: Hello'::text,
  '[]'::jsonb,to_jsonb('Hello'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'introducing-yourself'::text,2::smallint,'fill_blank'::text,'Complete this example: My name is Maya.'::text,
  '[]'::jsonb,to_jsonb('My name is Maya.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'everyday-objects'::text,2::smallint,'fill_blank'::text,'Complete this example: This is a book.'::text,
  '[]'::jsonb,to_jsonb('This is a book.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'the-verb-be'::text,2::smallint,'fill_blank'::text,'Complete this example: I am a student.'::text,
  '[]'::jsonb,to_jsonb('I am a student.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'subject-pronouns'::text,2::smallint,'fill_blank'::text,'Complete this example: He is my brother.'::text,
  '[]'::jsonb,to_jsonb('He is my brother.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'articles-a-an-the'::text,2::smallint,'fill_blank'::text,'Complete this example: a book'::text,
  '[]'::jsonb,to_jsonb('a book'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'basic-word-order'::text,2::smallint,'fill_blank'::text,'Complete this example: I read books.'::text,
  '[]'::jsonb,to_jsonb('I read books.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'asking-simple-questions'::text,2::smallint,'fill_blank'::text,'Complete this example: Do you study?'::text,
  '[]'::jsonb,to_jsonb('Do you study?'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'making-negative-sentences'::text,2::smallint,'fill_blank'::text,'Complete this example: I do not smoke.'::text,
  '[]'::jsonb,to_jsonb('I do not smoke.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'short-and-long-vowel-sounds'::text,2::smallint,'fill_blank'::text,'Complete this example: ship'::text,
  '[]'::jsonb,to_jsonb('ship'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'common-consonant-sounds'::text,2::smallint,'fill_blank'::text,'Complete this example: think'::text,
  '[]'::jsonb,to_jsonb('think'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'word-stress'::text,2::smallint,'fill_blank'::text,'Complete this example: TAble'::text,
  '[]'::jsonb,to_jsonb('TAble'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'reading-a-short-profile'::text,2::smallint,'fill_blank'::text,'Complete this example: Maya is a student.'::text,
  '[]'::jsonb,to_jsonb('Maya is a student.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'reading-a-daily-routine'::text,2::smallint,'fill_blank'::text,'Complete this example: Ravi wakes up at six.'::text,
  '[]'::jsonb,to_jsonb('Ravi wakes up at six.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'reading-a-simple-notice'::text,2::smallint,'fill_blank'::text,'Complete this example: The library opens at nine.'::text,
  '[]'::jsonb,to_jsonb('The library opens at nine.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'meeting-someone'::text,2::smallint,'fill_blank'::text,'Complete this example: Hello, I am Arun.'::text,
  '[]'::jsonb,to_jsonb('Hello, I am Arun.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'asking-for-help'::text,2::smallint,'fill_blank'::text,'Complete this example: Could you help me, please?'::text,
  '[]'::jsonb,to_jsonb('Could you help me, please?'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'shopping-basics'::text,2::smallint,'fill_blank'::text,'Complete this example: How much is this?'::text,
  '[]'::jsonb,to_jsonb('How much is this?'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'past-and-future-time-words'::text,2::smallint,'fill_blank'::text,'Complete this example: Yesterday, I visited my friend.'::text,
  '[]'::jsonb,to_jsonb('Yesterday, I visited my friend.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'past-simple-regular-verbs'::text,2::smallint,'fill_blank'::text,'Complete this example: Yesterday, I visited my friend.'::text,
  '[]'::jsonb,to_jsonb('Yesterday, I visited my friend.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'connecting-ideas-with-and-but-because'::text,2::smallint,'fill_blank'::text,'Complete this example: Yesterday, I visited my friend.'::text,
  '[]'::jsonb,to_jsonb('Yesterday, I visited my friend.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select '-ed-endings'::text,2::smallint,'fill_blank'::text,'Complete this example: Yesterday, I visited my friend.'::text,
  '[]'::jsonb,to_jsonb('Yesterday, I visited my friend.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'reading-a-short-email'::text,2::smallint,'fill_blank'::text,'Complete this example: Yesterday, I visited my friend.'::text,
  '[]'::jsonb,to_jsonb('Yesterday, I visited my friend.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'making-plans'::text,2::smallint,'fill_blank'::text,'Complete this example: Yesterday, I visited my friend.'::text,
  '[]'::jsonb,to_jsonb('Yesterday, I visited my friend.'::text),'This is one of the key examples from the lesson.','Read the example carefully and enter the complete phrase.'
 union all
 select 'greetings-and-goodbyes'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Hello','Good morning','Good evening'),to_jsonb('Hello'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'introducing-yourself'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('My name is Maya.','I am from Chennai.','Nice to meet you.'),to_jsonb('My name is Maya.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'everyday-objects'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('This is a book.','That is a pen.','It is a chair.'),to_jsonb('This is a book.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'the-verb-be'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('I am a student.','She is happy.','They are ready.'),to_jsonb('I am a student.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'subject-pronouns'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('He is my brother.','They are at home.','It is a small bag.'),to_jsonb('He is my brother.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'articles-a-an-the'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('a book','an apple','the teacher'),to_jsonb('a book'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'basic-word-order'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('I read books.','She drinks water.','They play football.'),to_jsonb('I read books.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'asking-simple-questions'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Do you study?','Does he work?','Are they ready?'),to_jsonb('Do you study?'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'making-negative-sentences'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('I do not smoke.','She does not drive.','He is not tired.'),to_jsonb('I do not smoke.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'short-and-long-vowel-sounds'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('ship','sheep','sit'),to_jsonb('ship'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'common-consonant-sounds'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('think','this','very'),to_jsonb('think'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'word-stress'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('TAble','beGIN','TEAcher'),to_jsonb('TAble'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'reading-a-short-profile'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Maya is a student.','She lives in Chennai.','She studies computer science.'),to_jsonb('Maya is a student.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'reading-a-daily-routine'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Ravi wakes up at six.','He has breakfast at seven.','He travels to college.'),to_jsonb('Ravi wakes up at six.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'reading-a-simple-notice'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('The library opens at nine.','The meeting is on Friday.','Bring your student ID.'),to_jsonb('The library opens at nine.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'meeting-someone'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Hello, I am Arun.','What is your name?','Nice to meet you.'),to_jsonb('Hello, I am Arun.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'asking-for-help'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Could you help me, please?','Can you repeat that?','I do not understand.'),to_jsonb('Could you help me, please?'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'shopping-basics'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('How much is this?','I would like this one.','Do you have a smaller size?'),to_jsonb('How much is this?'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'past-and-future-time-words'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.'),to_jsonb('Yesterday, I visited my friend.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'past-simple-regular-verbs'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.'),to_jsonb('Yesterday, I visited my friend.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'connecting-ideas-with-and-but-because'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.'),to_jsonb('Yesterday, I visited my friend.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select '-ed-endings'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.'),to_jsonb('Yesterday, I visited my friend.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'reading-a-short-email'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.'),to_jsonb('Yesterday, I visited my friend.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
 union all
 select 'making-plans'::text,3::smallint,'listening'::text,'Choose the phrase you hear in the lesson examples.'::text,
  jsonb_build_array('Yesterday, I visited my friend.','Tomorrow, I will study English.','I finished my work.'),to_jsonb('Yesterday, I visited my friend.'::text),'The phrase matches the first example in this lesson.','Use the speaker button to hear the examples.'
),
upserted as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select lm.id,es.exercise_type,es.prompt,es.options,es.position,es.hint
 from exercise_seed es join lesson_map lm on lm.slug=es.slug
 on conflict(lesson_id,position) do update set
  exercise_type=excluded.exercise_type,prompt=excluded.prompt,options=excluded.options,hint=excluded.hint
 returning id,lesson_id,position
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select u.id,es.answer,es.explanation
from upserted u
join lesson_map lm on lm.id=u.lesson_id
join exercise_seed es on es.slug=lm.slug and es.position=u.position
on conflict(exercise_id) do update set expected_answer=excluded.expected_answer,explanation=excluded.explanation;

insert into public.vocabulary_items(language_code,category_code,level,term,translation,pronunciation,part_of_speech,example_target,example_translation,sort_order,is_published)
values
('en','vocabulary','beginner','hello','a greeting','heh-LOH','interjection','Hello, how are you?','Hello, how are you?',1,true),
('en','vocabulary','beginner','please','used to make a request polite','pleez','adverb','Please open the door.','Please open the door.',2,true),
('en','vocabulary','beginner','thank you','an expression of gratitude','THANK-yoo','phrase','Thank you for your help.','Thank you for your help.',3,true),
('en','vocabulary','beginner','friend','a person you know and like','frend','noun','My friend lives nearby.','My friend lives nearby.',4,true),
('en','vocabulary','beginner','family','people related to you','FAM-uh-lee','noun','My family is supportive.','My family is supportive.',5,true),
('en','vocabulary','beginner','water','the clear liquid people drink','WAW-ter','noun','I drink water every day.','I drink water every day.',6,true),
('en','vocabulary','beginner','book','pages joined together for reading','book','noun','This is my English book.','This is my English book.',7,true),
('en','vocabulary','beginner','learn','to gain knowledge or a skill','lern','verb','I learn something new daily.','I learn something new daily.',8,true),
('en','vocabulary','beginner','question','a sentence asking for information','KWES-chun','noun','Please ask one question.','Please ask one question.',9,true),
('en','vocabulary','beginner','answer','a response to a question','AN-ser','noun','Write your answer clearly.','Write your answer clearly.',10,true),
('en','vocabulary','beginner','today','the present day','tuh-DAY','adverb','I have class today.','I have class today.',11,true),
('en','vocabulary','beginner','tomorrow','the day after today','tuh-MOR-oh','adverb','We will meet tomorrow.','We will meet tomorrow.',12,true)
on conflict(language_code,level,term) do update set translation=excluded.translation,example_target=excluded.example_target,
 example_translation=excluded.example_translation,is_published=true,updated_at=now();

