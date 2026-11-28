-- Phase 9 Japanese beginner content
begin;

insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('ja','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn common Japanese greetings for different times of day and simple farewells.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Choose a greeting','body','おはようございます (ohayō gozaimasu) is a polite good morning. こんにちは (konnichiwa) is a common daytime hello, and こんばんは (konbanwa) is used in the evening.'),
 jsonb_build_object('heading','Say goodbye','body','さようなら (sayōnara) is a standard farewell, while またね (mata ne) is a friendly, casual way to say see you.','examples',jsonb_build_array(
  jsonb_build_object('target','おはようございます','translation','Good morning (polite).'),
  jsonb_build_object('target','こんにちは','translation','Hello / Good afternoon.'),
  jsonb_build_object('target','こんばんは','translation','Good evening.'),
  jsonb_build_object('target','さようなら','translation','Goodbye.'),
  jsonb_build_object('target','またね','translation','See you (casual).')
 ))))),
('ja','grammar','basic-wa-and-desu','beginner','Using は and です','Build a polite basic sentence with the topic marker は and the copula です.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Meet the topic marker は','body','は marks what the sentence is about. Although it is written with the hiragana は, it is pronounced wa when used as a topic marker.'),
 jsonb_build_object('heading','Use です for polite statements','body','です (desu) completes a polite statement and often corresponds to am, is, or are in English. The pattern is topic + は + description + です.','examples',jsonb_build_array(
  jsonb_build_object('target','わたしは学生です。','translation','I am a student.'),
  jsonb_build_object('target','わたしはアナです。','translation','I am Ana.'),
  jsonb_build_object('target','これは本です。','translation','This is a book.')
 ))))),
('ja','sentence-formation','introduce-yourself','beginner','Introduce yourself','Put together a short, polite Japanese self-introduction using familiar expressions.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','わたしは…です means I am… or My name is…. Write many non-Japanese names in katakana; アナ is Ana.'),
 jsonb_build_object('heading','Add a greeting and origin','body','はじめまして is used when meeting someone for the first time. インドから来ました means I came from India. よろしくお願いします is a polite phrase used when asking for a good relationship or cooperation.','examples',jsonb_build_array(
  jsonb_build_object('target','はじめまして。','translation','Nice to meet you (at a first meeting).'),
  jsonb_build_object('target','わたしはアナです。','translation','I am Ana.'),
  jsonb_build_object('target','インドから来ました。','translation','I came from India.'),
  jsonb_build_object('target','よろしくお願いします。','translation','Pleased to meet you; I look forward to our relationship.')
 ))))),
('ja','pronunciation','pronouncing-arigatou','beginner','Pronouncing ありがとう','Practise a common Japanese expression of thanks and notice its long vowel.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Listen to ありがとう','body','ありがとう means thank you. Its romanisation is arigatō: the final o sound is held a little longer. The polite form is ありがとうございます (arigatō gozaimasu).','examples',jsonb_build_array(
  jsonb_build_object('target','ありがとう','translation','Thank you (casual).'),
  jsonb_build_object('target','ありがとうございます','translation','Thank you (polite).')
 )),
 jsonb_build_object('heading','Respond politely','body','どういたしまして means you are welcome. In everyday conversation, a simple いえいえ (not at all) is also common.','examples',jsonb_build_array(
  jsonb_build_object('target','どういたしまして','translation','You are welcome.'),
  jsonb_build_object('target','いえいえ','translation','Not at all.')
 ))))),
('ja','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short beginner passage written mainly with hiragana and katakana.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','はじめまして。わたしは ゆきです。インドから きました。がくせいです。'),
 jsonb_build_object('heading','Understand the meaning','body','Nice to meet you. I am Yuki. I came from India. I am a student. Spaces are added here to help beginners identify phrases; ordinary Japanese writing does not usually separate every word with spaces.','examples',jsonb_build_array(
  jsonb_build_object('target','わたしは ゆきです。','translation','I am Yuki.'),
  jsonb_build_object('target','インドから きました。','translation','I came from India.'),
  jsonb_build_object('target','がくせいです。','translation','I am a student.')
 ))))),
('ja','everyday-conversations','at-the-cafe','beginner','At the café','Order a drink politely and ask a simple question in a Japanese café.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Make a polite request','body','ください means please give me…. Put the item before it. コーヒーをください is a simple way to order coffee.'),
 jsonb_build_object('heading','Useful café phrases','body','お願いします (onegaishimasu) makes a request polite. いくらですか asks how much something costs.','examples',jsonb_build_array(
  jsonb_build_object('target','コーヒーをください。','translation','Coffee, please.'),
  jsonb_build_object('target','お願いします。','translation','Please / Thank you (polite request).'),
  jsonb_build_object('target','いくらですか。','translation','How much is it?')
 )))));

with exercise_seed(slug,exercise_type,prompt,options,expected_answer,explanation) as (
 values
 ('greetings-and-goodbyes','multiple_choice','Which Japanese expression means “Good morning” (polite)?','["こんばんは","おはようございます","さようなら","またね"]'::jsonb,'"おはようございます"'::jsonb,'おはようございます is the polite morning greeting.'),
 ('basic-wa-and-desu','fill_blank','Complete the sentence: わたし ___ 学生です。','[]'::jsonb,'"は"'::jsonb,'は marks the topic of the sentence and is pronounced wa in this use.'),
 ('introduce-yourself','multiple_choice','Which sentence means “I am Ana”?','["インドから来ました。","わたしはアナです。","またね。","これは本です。"]'::jsonb,'"わたしはアナです。"'::jsonb,'わたしはアナです means I am Ana.'),
 ('pronouncing-arigatou','listening','Listen to the Japanese expression and choose what you hear.','["こんにちは","ありがとう","すみません"]'::jsonb,'"ありがとう"'::jsonb,'ありがとう means thank you. The final o sound is held longer.'),
 ('a-short-introduction','multiple_choice','Where did Yuki come from?','["日本","インド","アメリカ","ちゅうごく"]'::jsonb,'"インド"'::jsonb,'The passage says インドから きました (I came from India).'),
 ('at-the-cafe','fill_blank','Complete the request: コーヒーを ___。','[]'::jsonb,'"ください"'::jsonb,'ください means please give me; コーヒーをください means coffee, please.')
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position)
select l.id,s.exercise_type,s.prompt,s.options,1 from exercise_seed s
join public.lessons l on l.slug=s.slug and l.language_code='ja';

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
 ('greetings-and-goodbyes','"おはようございます"'::jsonb,'おはようございます is the polite morning greeting.'),
 ('basic-wa-and-desu','"は"'::jsonb,'は marks the topic of the sentence and is pronounced wa in this use.'),
 ('introduce-yourself','"わたしはアナです。"'::jsonb,'わたしはアナです means I am Ana.'),
 ('pronouncing-arigatou','"ありがとう"'::jsonb,'ありがとう means thank you. The final o sound is held longer.'),
 ('a-short-introduction','"インド"'::jsonb,'The passage says インドから きました (I came from India).'),
 ('at-the-cafe','"ください"'::jsonb,'ください means please give me; コーヒーをください means coffee, please.')
) as s(slug,expected_answer,explanation) on s.slug=l.slug
where l.language_code='ja';

commit;