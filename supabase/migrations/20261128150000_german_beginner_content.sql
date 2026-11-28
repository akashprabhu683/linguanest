-- Phase 9 German content
begin;
insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('de','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn common German greetings and farewells.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Choose a greeting','body','German greetings often depend on the time of day. Hallo is a friendly hello. Guten Morgen is used in the morning, Guten Tag during the day, and Guten Abend in the evening.'),
 jsonb_build_object('heading','Useful expressions','body','Use Tschüss for an informal goodbye and Auf Wiedersehen for a more formal goodbye.','examples',jsonb_build_array(
  jsonb_build_object('target','Hallo!','translation','Hello!'),
  jsonb_build_object('target','Guten Morgen!','translation','Good morning!'),
  jsonb_build_object('target','Guten Tag!','translation','Good day! / Hello!'),
  jsonb_build_object('target','Guten Abend!','translation','Good evening!'),
  jsonb_build_object('target','Tschüss!','translation','Bye! (informal)'),
  jsonb_build_object('target','Auf Wiedersehen!','translation','Goodbye! (more formal)')
 ))))),
('de','grammar','introducing-sein','beginner','Introducing the verb sein','Use sein to say who you are and describe how you feel.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','What does sein mean?','body','Sein means to be. With ich use bin, with du use bist, and with er or sie use ist.'),
 jsonb_build_object('heading','Use ich bin','body','Place ich bin before an adjective or noun phrase. German nouns begin with a capital letter.','examples',jsonb_build_array(
  jsonb_build_object('target','Ich bin müde.','translation','I am tired.'),
  jsonb_build_object('target','Ich bin Student.','translation','I am a male student.'),
  jsonb_build_object('target','Ich bin Studentin.','translation','I am a female student.'),
  jsonb_build_object('target','Du bist freundlich.','translation','You are friendly.')
 ))))),
('de','sentence-formation','introduce-yourself','beginner','Introduce yourself','Build a simple German introduction using your name and where you are from.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','Use Ich heiße followed by your name to say My name is. Use Ich komme aus to say where you come from.'),
 jsonb_build_object('heading','Build a short introduction','body','Start with a greeting, say your name, and add your country or city.','examples',jsonb_build_array(
  jsonb_build_object('target','Ich heiße Anna.','translation','My name is Anna.'),
  jsonb_build_object('target','Ich komme aus Indien.','translation','I come from India.'),
  jsonb_build_object('target','Ich wohne in Chennai.','translation','I live in Chennai.'),
  jsonb_build_object('target','Freut mich!','translation','Nice to meet you!')
 ))))),
('de','pronunciation','pronounce-danke','beginner','Pronouncing danke','Practise the German expression danke and notice its vowel sounds.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Listen to danke','body','Danke means thank you. Its pronunciation is approximately DAHN-kuh. The final e is a short, relaxed vowel.'),
 jsonb_build_object('heading','Practise a polite exchange','body','Danke is a common way to say thank you. Bitte can mean please or you are welcome.','examples',jsonb_build_array(
  jsonb_build_object('target','Danke!','translation','Thank you!'),
  jsonb_build_object('target','Bitte!','translation','Please! / You are welcome!'),
  jsonb_build_object('target','Vielen Dank!','translation','Many thanks!')
 ))))),
('de','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short German introduction and identify key personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','Hallo! Ich heiße Lena. Ich komme aus Berlin. Ich lerne Deutsch und Englisch. Ich bin Studentin.'),
 jsonb_build_object('heading','Understand the meaning','body','Hello! My name is Lena. I come from Berlin. I am learning German and English. I am a female student.','examples',jsonb_build_array(
  jsonb_build_object('target','Ich komme aus Berlin.','translation','I come from Berlin.'),
  jsonb_build_object('target','Ich lerne Deutsch und Englisch.','translation','I am learning German and English.'),
  jsonb_build_object('target','Ich bin Studentin.','translation','I am a female student.')
 ))))),
('de','everyday-conversations','at-the-bakery','beginner','At the bakery','Use a polite phrase to order a bread roll at a German bakery.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','A polite way to order','body','Use Ich hätte gern ... bitte to say I would like ... please. It is a polite phrase when ordering food or drinks.'),
 jsonb_build_object('heading','Try a simple order','body','Brötchen means bread roll. The phrase ein Brötchen uses ein because Brötchen is neuter.','examples',jsonb_build_array(
  jsonb_build_object('target','Ich hätte gern ein Brötchen, bitte.','translation','I would like a bread roll, please.'),
  jsonb_build_object('target','Was kostet das?','translation','How much does that cost?'),
  jsonb_build_object('target','Danke schön!','translation','Thank you very much!')
 )))));
with exercise_seed(slug,exercise_type,prompt,options,expected_answer,explanation) as (
 values
 ('greetings-and-goodbyes','multiple_choice','Which German expression means “Good evening”?','["Guten Morgen","Guten Tag","Guten Abend","Gute Nacht"]'::jsonb,'"Guten Abend"'::jsonb,'Guten Abend is the standard greeting for the evening.'),
 ('introducing-sein','fill_blank','Complete the sentence: Ich ___ müde. (I am tired.)','[]'::jsonb,'"bin"'::jsonb,'Use bin with ich: Ich bin müde.'),
 ('introduce-yourself','multiple_choice','Which sentence means “My name is Anna”?','["Ich bin Anna.","Ich heiße Anna.","Ich komme aus Anna.","Guten Abend, Anna."]'::jsonb,'"Ich heiße Anna."'::jsonb,'Ich heiße Anna means My name is Anna.'),
 ('pronounce-danke','listening','Listen to the German expression and choose what you hear.','["Danke","Bitte","Entschuldigung"]'::jsonb,'"Danke"'::jsonb,'The expression is Danke, meaning Thank you.'),
 ('a-short-introduction','multiple_choice','Where does Lena come from?','["Berlin","München","Hamburg","Köln"]'::jsonb,'"Berlin"'::jsonb,'The passage says Ich komme aus Berlin.'),
 ('at-the-bakery','fill_blank','Complete the order: Ich hätte gern ein ___, bitte. (I would like a bread roll, please.)','[]'::jsonb,'"Brötchen"'::jsonb,'Brötchen means bread roll. The complete phrase is ein Brötchen.')
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position)
select l.id,s.exercise_type,s.prompt,s.options,1 from exercise_seed s
join public.lessons l on l.slug=s.slug and l.language_code='de';
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
 ('greetings-and-goodbyes','"Guten Abend"'::jsonb,'Guten Abend is the standard greeting for the evening.'),
 ('introducing-sein','"bin"'::jsonb,'Use bin with ich: Ich bin müde.'),
 ('introduce-yourself','"Ich heiße Anna."'::jsonb,'Ich heiße Anna means My name is Anna.'),
 ('pronounce-danke','"Danke"'::jsonb,'The expression is Danke, meaning Thank you.'),
 ('a-short-introduction','"Berlin"'::jsonb,'The passage says Ich komme aus Berlin.'),
 ('at-the-bakery','"Brötchen"'::jsonb,'Brötchen means bread roll. The complete phrase is ein Brötchen.')
) as s(slug,expected_answer,explanation) on s.slug=l.slug
where l.language_code='de';
commit;