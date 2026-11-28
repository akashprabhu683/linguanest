-- LinguaNest: Modern Standard Arabic beginner content pack (six categories, three exercises each)
begin;
insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('ar','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn common Modern Standard Arabic greetings, thanks, and farewells.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Greet someone','body','مرحبًا means hello. صباح الخير means good morning, and مساء الخير means good evening.'),
 jsonb_build_object('heading','Say thanks and goodbye','body','شكرًا means thank you. إلى اللقاء is a common way to say goodbye.','examples',jsonb_build_array(
 jsonb_build_object('target','مرحبًا','translation','Hello.'),
 jsonb_build_object('target','صباح الخير','translation','Good morning.'),
 jsonb_build_object('target','شكرًا','translation','Thank you.'),
 jsonb_build_object('target','إلى اللقاء','translation','Goodbye / Until we meet.')
 ))))),
('ar','grammar','basic-pronouns-and-noun-sentences','beginner','Basic pronouns and noun sentences','Use simple Arabic pronouns and present-tense noun sentences.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Meet the pronouns','body','أنا means I. أنتَ addresses a male listener and أنتِ addresses a female listener. هو means he and هي means she.'),
 jsonb_build_object('heading','Build a present-tense statement','body','In a simple present-tense Arabic noun sentence, the pronoun can be followed directly by a noun or description; a separate present-tense word for am / is / are is usually not written. أنا طالب means I am a male student; أنا طالبة means I am a female student.','examples',jsonb_build_array(
 jsonb_build_object('target','أنا طالب.','translation','I am a male student.'),
 jsonb_build_object('target','أنا طالبة.','translation','I am a female student.'),
 jsonb_build_object('target','هي معلمة.','translation','She is a teacher.')
 ))))),
('ar','sentence-formation','introduce-yourself','beginner','Introduce yourself','Build a short Arabic introduction with your name and country.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','اسمي… means My name is…. Add your name after اسمي.'),
 jsonb_build_object('heading','Say where you are from','body','أنا من الهند means I am from India. تشرفت بمعرفتك means pleased to meet you.','examples',jsonb_build_array(
 jsonb_build_object('target','اسمي آنا.','translation','My name is Anna.'),
 jsonb_build_object('target','أنا من الهند.','translation','I am from India.'),
 jsonb_build_object('target','تشرفت بمعرفتك.','translation','Pleased to meet you.')
 ))))),
('ar','pronunciation','pronouncing-shukran','beginner','Pronouncing شكرًا','Practise a common Arabic expression of thanks.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say شكرًا','body','شكرًا (shukran) means thank you. The written form includes a final tanwīn mark in fully vocalised text; everyday writing often omits short-vowel marks.'),
 jsonb_build_object('heading','Use polite expressions','body','شكرًا جزيلًا means thank you very much. من فضلك means please when addressing a male listener; من فضلكِ is the feminine form.','examples',jsonb_build_array(
 jsonb_build_object('target','شكرًا','translation','Thank you.'),
 jsonb_build_object('target','شكرًا جزيلًا','translation','Thank you very much.'),
 jsonb_build_object('target','من فضلك','translation','Please (to a male listener).')
 ))))),
('ar','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short Modern Standard Arabic passage and identify personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','مرحبًا. اسمي ليلى. أنا من الهند. أتعلم اللغة العربية.'),
 jsonb_build_object('heading','Understand the meaning','body','Hello. My name is Layla. I am from India. I am learning Arabic. Arabic is written from right to left.','examples',jsonb_build_array(
 jsonb_build_object('target','اسمي ليلى.','translation','My name is Layla.'),
 jsonb_build_object('target','أنا من الهند.','translation','I am from India.'),
 jsonb_build_object('target','أتعلم اللغة العربية.','translation','I am learning Arabic.')
 ))))),
('ar','everyday-conversations','at-the-cafe','beginner','At the café','Order coffee politely and ask for the price in Arabic.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Order politely','body','أريد قهوة من فضلك means I would like coffee, please. أريد means I want / would like.'),
 jsonb_build_object('heading','Ask the price','body','بكم هذا؟ means how much is this?','examples',jsonb_build_array(
 jsonb_build_object('target','أريد قهوة من فضلك.','translation','I would like coffee, please.'),
 jsonb_build_object('target','من فضلك','translation','Please.'),
 jsonb_build_object('target','بكم هذا؟','translation','How much is this?')
 )))));

with seed(slug,exercise_type,prompt,options,hint,expected_answer,explanation,position) as (values
('greetings-and-goodbyes','multiple_choice','Which Arabic expression means “Hello”?','["شكرًا","مرحبًا","إلى اللقاء","صباح الخير"]'::jsonb,'Choose the expression used when meeting someone.','"مرحبًا"'::jsonb,'مرحبًا means hello.',1),
('greetings-and-goodbyes','multiple_choice','What does شكرًا mean?','["Goodbye","Thank you","Good morning","Please"]'::jsonb,'It expresses appreciation.','"Thank you"'::jsonb,'شكرًا means thank you.',2),
('greetings-and-goodbyes','multiple_choice','Which phrase means “Good morning”?','["مساء الخير","إلى اللقاء","صباح الخير","مرحبًا"]'::jsonb,'صباح refers to the morning.','"صباح الخير"'::jsonb,'صباح الخير means good morning.',3),
('basic-pronouns-and-noun-sentences','multiple_choice','Which Arabic pronoun means “I”?','["أنتَ","هو","أنا","هي"]'::jsonb,'Choose the first-person singular pronoun.','"أنا"'::jsonb,'أنا means I.',1),
('basic-pronouns-and-noun-sentences','multiple_choice','Which sentence means “I am a student” (male speaker)?','["أنا معلمة.","أنا طالب.","هي طالبة.","أنتَ طالب."]'::jsonb,'طالب is the masculine word for student.','"أنا طالب."'::jsonb,'أنا طالب means I am a male student.',2),
('basic-pronouns-and-noun-sentences','multiple_choice','Which pronoun means “she”?','["هو","أنا","أنتَ","هي"]'::jsonb,'It is the feminine third-person singular pronoun.','"هي"'::jsonb,'هي means she.',3),
('introduce-yourself','multiple_choice','Which Arabic phrase means “My name is…”?','["أنا من","اسمي","شكرًا","صباح الخير"]'::jsonb,'It is the word used before a person’s name.','"اسمي"'::jsonb,'اسمي means my name.',1),
('introduce-yourself','multiple_choice','Which sentence means “I am from India”?','["أنا من الهند.","اسمي آنا.","أتعلم العربية.","تشرفت بمعرفتك."]'::jsonb,'Find the sentence containing الهند, India.','"أنا من الهند."'::jsonb,'أنا من الهند means I am from India.',2),
('introduce-yourself','multiple_choice','What does تشرفت بمعرفتك mean?','["Goodbye","Pleased to meet you","Thank you","Good morning"]'::jsonb,'It is used when meeting someone.','"Pleased to meet you"'::jsonb,'تشرفت بمعرفتك means pleased to meet you.',3),
('pronouncing-shukran','listening','Listen to the Arabic expression and choose what you hear.','["مرحبًا","شكرًا","من فضلك","إلى اللقاء"]'::jsonb,'The target is a common expression of thanks.','"شكرًا"'::jsonb,'شكرًا means thank you.',1),
('pronouncing-shukran','multiple_choice','Which phrase means “Thank you very much”?','["شكرًا جزيلًا","صباح الخير","إلى اللقاء","أنا طالب"]'::jsonb,'It adds جزيلًا to express a great deal of thanks.','"شكرًا جزيلًا"'::jsonb,'شكرًا جزيلًا means thank you very much.',2),
('pronouncing-shukran','multiple_choice','What does من فضلك mean?','["Please","Goodbye","Student","Coffee"]'::jsonb,'It is used to make a request polite.','"Please"'::jsonb,'من فضلك means please when addressing a male listener.',3),
('a-short-introduction','multiple_choice','What is the speaker’s name?','["آنا","ليلى","مريم","سارة"]'::jsonb,'Look at the word after اسمي.','"ليلى"'::jsonb,'The passage says اسمي ليلى.',1),
('a-short-introduction','multiple_choice','Where is Layla from?','["مصر","الهند","المغرب","لبنان"]'::jsonb,'Find the country after أنا من.','"الهند"'::jsonb,'The passage says أنا من الهند.',2),
('a-short-introduction','multiple_choice','Which language is Layla learning?','["الإنجليزية","الفرنسية","العربية","الإسبانية"]'::jsonb,'The final phrase names the language.','"العربية"'::jsonb,'The passage says أتعلم اللغة العربية.',3),
('at-the-cafe','multiple_choice','How do you say “I would like coffee, please”?','["أريد قهوة من فضلك.","مرحبًا.","شكرًا.","اسمي ليلى."]'::jsonb,'Choose the sentence containing أريد قهوة.','"أريد قهوة من فضلك."'::jsonb,'أريد قهوة من فضلك means I would like coffee, please.',1),
('at-the-cafe','multiple_choice','Which phrase means “Please”?','["من فضلك","شكرًا","إلى اللقاء","طالب"]'::jsonb,'It is the polite request expression.','"من فضلك"'::jsonb,'من فضلك means please.',2),
('at-the-cafe','multiple_choice','How do you ask “How much is this?”','["أين هذا؟","بكم هذا؟","من أنت؟","ما اسمك؟"]'::jsonb,'Look for بكم, asking about price.','"بكم هذا؟"'::jsonb,'بكم هذا؟ means how much is this?',3)
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,s.exercise_type,s.prompt,s.options,s.hint,s.position
from seed s join public.lessons l on l.language_code='ar' and l.slug=s.slug;

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
('greetings-and-goodbyes',1,'"مرحبًا"'::jsonb,'مرحبًا means hello.'),
('greetings-and-goodbyes',2,'"Thank you"'::jsonb,'شكرًا means thank you.'),
('greetings-and-goodbyes',3,'"صباح الخير"'::jsonb,'صباح الخير means good morning.'),
('basic-pronouns-and-noun-sentences',1,'"أنا"'::jsonb,'أنا means I.'),
('basic-pronouns-and-noun-sentences',2,'"أنا طالب."'::jsonb,'أنا طالب means I am a male student.'),
('basic-pronouns-and-noun-sentences',3,'"هي"'::jsonb,'هي means she.'),
('introduce-yourself',1,'"اسمي"'::jsonb,'اسمي means my name.'),
('introduce-yourself',2,'"أنا من الهند."'::jsonb,'أنا من الهند means I am from India.'),
('introduce-yourself',3,'"Pleased to meet you"'::jsonb,'تشرفت بمعرفتك means pleased to meet you.'),
('pronouncing-shukran',1,'"شكرًا"'::jsonb,'شكرًا means thank you.'),
('pronouncing-shukran',2,'"شكرًا جزيلًا"'::jsonb,'شكرًا جزيلًا means thank you very much.'),
('pronouncing-shukran',3,'"Please"'::jsonb,'من فضلك means please.',),
('a-short-introduction',1,'"ليلى"'::jsonb,'The passage says اسمي ليلى.'),
('a-short-introduction',2,'"الهند"'::jsonb,'The passage says أنا من الهند.'),
('a-short-introduction',3,'"العربية"'::jsonb,'The passage says أتعلم اللغة العربية.'),
('at-the-cafe',1,'"أريد قهوة من فضلك."'::jsonb,'أريد قهوة من فضلك means I would like coffee, please.'),
('at-the-cafe',2,'"من فضلك"'::jsonb,'من فضلك means please.'),
('at-the-cafe',3,'"بكم هذا؟"'::jsonb,'بكم هذا؟ means how much is this?')
) as s(slug,position,expected_answer,explanation)
on s.slug=l.slug and s.position=e.position
where l.language_code='ar';
commit;