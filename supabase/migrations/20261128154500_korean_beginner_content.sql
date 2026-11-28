-- Phase 9 Korean beginner content
begin;

insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('ko','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn common Korean greetings and simple ways to say goodbye.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Greet someone politely','body','안녕하세요 (annyeonghaseyo) is the standard polite hello and can be used at most times of day. 안녕 (annyeong) is casual and is best used with close friends or people younger than you.'),
 jsonb_build_object('heading','Say goodbye','body','안녕히 가세요 is said to someone who is leaving; 안녕히 계세요 is said when you are the one leaving and the other person stays. 감사합니다 means thank you.','examples',jsonb_build_array(
  jsonb_build_object('target','안녕하세요','translation','Hello (polite).'),
  jsonb_build_object('target','안녕','translation','Hi / Bye (casual).'),
  jsonb_build_object('target','안녕히 가세요','translation','Goodbye (to the person leaving).'),
  jsonb_build_object('target','안녕히 계세요','translation','Goodbye (when you are leaving).'),
  jsonb_build_object('target','감사합니다','translation','Thank you (polite).')
 ))))),
('ko','grammar','basic-eun-neun-and-imnida','beginner','Using 은/는 and 입니다','Build a polite introduction with the topic particle 은/는 and the formal-polite ending 입니다.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Choose 은 or 는','body','은/는 marks the topic. Use 은 after a consonant-ending syllable and 는 after a vowel-ending syllable. For example, 학생 ends in a consonant, so use 학생은; 저는 follows 저, which ends in a vowel sound.'),
 jsonb_build_object('heading','Make a polite statement','body','입니다 is a formal-polite form meaning am, is, or are after a noun.','examples',jsonb_build_array(
  jsonb_build_object('target','저는 학생입니다.','translation','I am a student.'),
  jsonb_build_object('target','저는 아나입니다.','translation','I am Ana.'),
  jsonb_build_object('target','여기는 학교입니다.','translation','This place is a school.')
 ))))),
('ko','sentence-formation','introduce-yourself','beginner','Introduce yourself','Put together a short polite self-introduction in Korean.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','저는 …입니다 means I am …. Use 저는 for a polite I-as-topic expression. Foreign names are commonly written in Hangul; Ana can be written 아나.'),
 jsonb_build_object('heading','Add your origin and greeting','body','인도에서 왔습니다 means I came from India. 처음 뵙겠습니다 is a formal first-meeting greeting, and 만나서 반갑습니다 means nice to meet you.','examples',jsonb_build_array(
  jsonb_build_object('target','안녕하세요.','translation','Hello.'),
  jsonb_build_object('target','저는 아나입니다.','translation','I am Ana.'),
  jsonb_build_object('target','인도에서 왔습니다.','translation','I came from India.'),
  jsonb_build_object('target','만나서 반갑습니다.','translation','Nice to meet you.')
 ))))),
('ko','pronunciation','pronouncing-gamsahamnida','beginner','Pronouncing 감사합니다','Practise a common polite expression of thanks and notice natural sound changes.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say 감사합니다','body','감사합니다 means thank you. It is commonly romanised as gamsahamnida. In natural speech, the sounds connect and change slightly; use the Hangul spelling as your main reference.'),
 jsonb_build_object('heading','Respond politely','body','천만에요 means you are welcome, although in everyday Korean speakers often respond with 괜찮아요 (it is okay) or simply acknowledge the thanks.','examples',jsonb_build_array(
  jsonb_build_object('target','감사합니다','translation','Thank you (polite).'),
  jsonb_build_object('target','고맙습니다','translation','Thank you (polite).'),
  jsonb_build_object('target','괜찮아요','translation','It is okay / No problem.')
 ))))),
('ko','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short beginner passage in Hangul and identify basic personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','안녕하세요. 저는 유나입니다. 인도에서 왔습니다. 학생입니다.'),
 jsonb_build_object('heading','Understand the meaning','body','Hello. I am Yuna. I came from India. I am a student. Korean often omits a subject when the context makes it clear. The passage uses 저는 to introduce the topic and then omits it in the final sentence.','examples',jsonb_build_array(
  jsonb_build_object('target','저는 유나입니다.','translation','I am Yuna.'),
  jsonb_build_object('target','인도에서 왔습니다.','translation','I came from India.'),
  jsonb_build_object('target','학생입니다.','translation','I am a student.')
 ))))),
('ko','everyday-conversations','at-the-cafe','beginner','At the café','Order a drink politely and ask for the price in a Korean café.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Make a polite request','body','주세요 means please give me. Put the item before 주세요. 커피 주세요 is a natural, simple way to ask for coffee.'),
 jsonb_build_object('heading','Useful café phrases','body','아메리카노 한 잔 주세요 means one Americano, please. 얼마예요? asks how much something costs.','examples',jsonb_build_array(
  jsonb_build_object('target','커피 주세요.','translation','Coffee, please.'),
  jsonb_build_object('target','아메리카노 한 잔 주세요.','translation','One Americano, please.'),
  jsonb_build_object('target','얼마예요?','translation','How much is it?')
 )))));

with exercise_seed(slug,exercise_type,prompt,options) as (
 values
 ('greetings-and-goodbyes','multiple_choice','Which Korean expression is a polite way to say “Hello”?','["안녕","안녕하세요","안녕히 가세요","감사합니다"]'::jsonb),
 ('basic-eun-neun-and-imnida','fill_blank','Complete the sentence: 저는 학생___ .','[]'::jsonb),
 ('introduce-yourself','multiple_choice','Which sentence means “I am Ana”?','["인도에서 왔습니다.","저는 아나입니다.","안녕히 계세요.","커피 주세요."]'::jsonb),
 ('pronouncing-gamsahamnida','listening','Listen to the Korean expression and choose what you hear.','["안녕하세요","감사합니다","괜찮아요"]'::jsonb),
 ('a-short-introduction','multiple_choice','Where did Yuna come from?','["한국","인도","일본","중국"]'::jsonb),
 ('at-the-cafe','fill_blank','Complete the request: 커피 ___ .','[]'::jsonb)
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position)
select l.id,s.exercise_type,s.prompt,s.options,1 from exercise_seed s
join public.lessons l on l.slug=s.slug and l.language_code='ko';

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
 ('greetings-and-goodbyes','"안녕하세요"'::jsonb,'안녕하세요 is the standard polite greeting.'),
 ('basic-eun-neun-and-imnida','"입니다"'::jsonb,'학생입니다 is the polite formal-polite statement meaning I am a student.'),
 ('introduce-yourself','"저는 아나입니다."'::jsonb,'저는 아나입니다 means I am Ana.'),
 ('pronouncing-gamsahamnida','"감사합니다"'::jsonb,'감사합니다 means thank you.'),
 ('a-short-introduction','"인도"'::jsonb,'The passage says 인도에서 왔습니다 (I came from India).'),
 ('at-the-cafe','"주세요"'::jsonb,'주세요 means please give me; 커피 주세요 means coffee, please.')
) as s(slug,expected_answer,explanation) on s.slug=l.slug
where l.language_code='ko';

commit;