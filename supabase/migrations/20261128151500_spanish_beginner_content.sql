-- Phase 9 Spanish beginner content
begin;

insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('es','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn useful Spanish greetings and farewells for everyday situations.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Choose a greeting','body','Hola is a friendly hello that works at any time of day. Buenos días is used in the morning, buenas tardes in the afternoon, and buenas noches in the evening or at night.'),
 jsonb_build_object('heading','Useful expressions','body','Adiós is a standard goodbye. Hasta luego means see you later, and nos vemos means see you.','examples',jsonb_build_array(
  jsonb_build_object('target','¡Hola!','translation','Hello!'),
  jsonb_build_object('target','¡Buenos días!','translation','Good morning!'),
  jsonb_build_object('target','¡Buenas tardes!','translation','Good afternoon!'),
  jsonb_build_object('target','¡Buenas noches!','translation','Good evening! / Good night!'),
  jsonb_build_object('target','¡Hasta luego!','translation','See you later!'),
  jsonb_build_object('target','¡Adiós!','translation','Goodbye!')
 ))))),
('es','grammar','introducing-ser','beginner','Introducing the verb ser','Use ser to talk about identity, origin, and characteristics.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','What does ser mean?','body','Ser means to be. Use soy with yo (I), eres with tú (you), and es with él or ella (he or she).'),
 jsonb_build_object('heading','Build simple sentences','body','Place the correct form of ser before a noun or adjective. Spanish subject pronouns are often omitted when the verb ending makes the subject clear.','examples',jsonb_build_array(
  jsonb_build_object('target','Soy estudiante.','translation','I am a student.'),
  jsonb_build_object('target','Eres amable.','translation','You are kind.'),
  jsonb_build_object('target','Ella es profesora.','translation','She is a teacher.'),
  jsonb_build_object('target','Somos amigos.','translation','We are friends.')
 ))))),
('es','sentence-formation','introduce-yourself','beginner','Introduce yourself','Build a short introduction with your name, origin, and place of residence.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','Use Me llamo followed by your name to say My name is. Use Soy de to say where you are from.'),
 jsonb_build_object('heading','Put your introduction together','body','Start with Hola, say your name, and add where you are from or where you live.','examples',jsonb_build_array(
  jsonb_build_object('target','Me llamo Ana.','translation','My name is Ana.'),
  jsonb_build_object('target','Soy de la India.','translation','I am from India.'),
  jsonb_build_object('target','Vivo en Chennai.','translation','I live in Chennai.'),
  jsonb_build_object('target','Mucho gusto.','translation','Nice to meet you.')
 ))))),
('es','pronunciation','pronounce-gracias','beginner','Pronouncing gracias','Practise gracias and notice how pronunciation can vary across Spanish-speaking regions.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Listen to gracias','body','Gracias means thank you. In much of Latin America, the c before i is pronounced like s (GRAH-syahs). In much of Spain, it is pronounced like the English th in think (GRAH-thyahs). Both are standard regional pronunciations.'),
 jsonb_build_object('heading','Practise a polite exchange','body','Por favor means please. De nada means you are welcome.','examples',jsonb_build_array(
  jsonb_build_object('target','¡Gracias!','translation','Thank you!'),
  jsonb_build_object('target','Por favor.','translation','Please.'),
  jsonb_build_object('target','De nada.','translation','You are welcome.')
 ))))),
('es','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a simple Spanish introduction and identify personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','¡Hola! Me llamo Sofía. Soy de México, pero vivo en Madrid. Estudio español e inglés. Soy estudiante.'),
 jsonb_build_object('heading','Understand the meaning','body','Hello! My name is Sofía. I am from Mexico, but I live in Madrid. I study Spanish and English. I am a student.','examples',jsonb_build_array(
  jsonb_build_object('target','Soy de México.','translation','I am from Mexico.'),
  jsonb_build_object('target','Vivo en Madrid.','translation','I live in Madrid.'),
  jsonb_build_object('target','Estudio español e inglés.','translation','I study Spanish and English.')
 ))))),
('es','everyday-conversations','at-the-cafe','beginner','At the café','Order a drink politely and ask for the price in Spanish.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','A polite way to order','body','Quisiera means I would like. Use it with a drink or food item, followed by por favor to make a polite request.'),
 jsonb_build_object('heading','Try a simple order','body','Un café con leche is a coffee with milk. You can ask ¿Cuánto cuesta? to find out the price.','examples',jsonb_build_array(
  jsonb_build_object('target','Quisiera un café con leche, por favor.','translation','I would like a coffee with milk, please.'),
  jsonb_build_object('target','¿Cuánto cuesta?','translation','How much does it cost?'),
  jsonb_build_object('target','La cuenta, por favor.','translation','The bill, please.')
 )))));

with exercise_seed(slug,exercise_type,prompt,options,expected_answer,explanation) as (
 values
 ('greetings-and-goodbyes','multiple_choice','Which Spanish expression means “Good morning”?','["Buenas noches","Buenos días","Hasta luego","Adiós"]'::jsonb,'"Buenos días"'::jsonb,'Buenos días is the standard greeting for the morning.'),
 ('introducing-ser','fill_blank','Complete the sentence: Yo ___ estudiante. (I am a student.)','[]'::jsonb,'"soy"'::jsonb,'Use soy with yo: Yo soy estudiante.'),
 ('introduce-yourself','multiple_choice','Which sentence means “My name is Ana”?','["Soy de Ana.","Me llamo Ana.","Vivo Ana.","Mucho gusto, Ana."]'::jsonb,'"Me llamo Ana."'::jsonb,'Me llamo Ana means My name is Ana.'),
 ('pronounce-gracias','listening','Listen to the Spanish expression and choose what you hear.','["Por favor","De nada","Gracias"]'::jsonb,'"Gracias"'::jsonb,'Gracias means Thank you.'),
 ('a-short-introduction','multiple_choice','Where does Sofía live?','["México","Madrid","Chennai","Buenos Aires"]'::jsonb,'"Madrid"'::jsonb,'The passage says Vivo en Madrid.'),
 ('at-the-cafe','fill_blank','Complete the polite order: Quisiera un café con leche, por ___.','[]'::jsonb,'"favor"'::jsonb,'Por favor means please.')
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position)
select l.id,s.exercise_type,s.prompt,s.options,1 from exercise_seed s
join public.lessons l on l.slug=s.slug and l.language_code='es';

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
 ('greetings-and-goodbyes','"Buenos días"'::jsonb,'Buenos días is the standard greeting for the morning.'),
 ('introducing-ser','"soy"'::jsonb,'Use soy with yo: Yo soy estudiante.'),
 ('introduce-yourself','"Me llamo Ana."'::jsonb,'Me llamo Ana means My name is Ana.'),
 ('pronounce-gracias','"Gracias"'::jsonb,'Gracias means Thank you.'),
 ('a-short-introduction','"Madrid"'::jsonb,'The passage says Vivo en Madrid.'),
 ('at-the-cafe','"favor"'::jsonb,'Por favor means please.')
) as s(slug,expected_answer,explanation) on s.slug=l.slug
where l.language_code='es';

commit;