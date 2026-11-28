-- LinguaNest: Simplified Chinese beginner content pack (six categories, three exercises each)
begin;
insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('zh','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn common Mandarin greetings, thanks, and farewells in simplified Chinese.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Greet someone','body','你好 (nǐ hǎo) is a common hello. 早上好 (zǎoshang hǎo) means good morning.'),
 jsonb_build_object('heading','Say thanks and goodbye','body','谢谢 (xièxie) means thank you. 再见 (zàijiàn) means goodbye.','examples',jsonb_build_array(
 jsonb_build_object('target','你好','translation','Hello.'),
 jsonb_build_object('target','早上好','translation','Good morning.'),
 jsonb_build_object('target','谢谢','translation','Thank you.'),
 jsonb_build_object('target','再见','translation','Goodbye.')
 ))))),
('zh','grammar','basic-shi-and-pronouns','beginner','Using 是 and pronouns','Build simple Mandarin statements with pronouns and 是.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Meet the pronouns','body','我 means I, 你 means you, and 他 / 她 means he / she.'),
 jsonb_build_object('heading','Use 是','body','是 (shì) links a subject to a noun or identity. 我是学生 means I am a student. Do not normally use 是 directly before an adjective.','examples',jsonb_build_array(
 jsonb_build_object('target','我是学生。','translation','I am a student.'),
 jsonb_build_object('target','你是老师。','translation','You are a teacher.'),
 jsonb_build_object('target','她是医生。','translation','She is a doctor.')
 ))))),
('zh','sentence-formation','introduce-yourself','beginner','Introduce yourself','Create a short Mandarin introduction with your name and country.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','我叫… (wǒ jiào…) means My name is…. Add your name after 叫.'),
 jsonb_build_object('heading','Say where you are from','body','我来自印度 means I am from India. 很高兴认识你 means nice to meet you.','examples',jsonb_build_array(
 jsonb_build_object('target','我叫安娜。','translation','My name is Anna.'),
 jsonb_build_object('target','我来自印度。','translation','I am from India.'),
 jsonb_build_object('target','很高兴认识你。','translation','Nice to meet you.')
 ))))),
('zh','pronunciation','pronouncing-xiexie','beginner','Pronouncing 谢谢','Practise a common Mandarin expression of thanks and notice its tones.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say 谢谢','body','谢谢 (xièxie) means thank you. The first syllable has a falling fourth tone; the second syllable is commonly light.'),
 jsonb_build_object('heading','Use polite expressions','body','非常感谢 means thank you very much. 请 (qǐng) means please.','examples',jsonb_build_array(
 jsonb_build_object('target','谢谢','translation','Thank you.'),
 jsonb_build_object('target','非常感谢','translation','Thank you very much.'),
 jsonb_build_object('target','请','translation','Please.')
 ))))),
('zh','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short Mandarin passage and identify personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','你好！我叫小美。我住在钦奈。我在学习中文。'),
 jsonb_build_object('heading','Understand the meaning','body','Hello! My name is Xiaomei. I live in Chennai. I am learning Chinese.','examples',jsonb_build_array(
 jsonb_build_object('target','我叫小美。','translation','My name is Xiaomei.'),
 jsonb_build_object('target','我住在钦奈。','translation','I live in Chennai.'),
 jsonb_build_object('target','我在学习中文。','translation','I am learning Chinese.')
 ))))),
('zh','everyday-conversations','at-the-cafe','beginner','At the café','Order coffee politely and ask for the price in Mandarin.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Order politely','body','请给我一杯咖啡 means please give me a cup of coffee. 一杯 means one cup of.'),
 jsonb_build_object('heading','Ask the price','body','这个多少钱？ means how much is this?','examples',jsonb_build_array(
 jsonb_build_object('target','请给我一杯咖啡。','translation','A cup of coffee, please.'),
 jsonb_build_object('target','请','translation','Please.'),
 jsonb_build_object('target','这个多少钱？','translation','How much is this?')
 )))));

with seed(slug,exercise_type,prompt,options,hint,expected_answer,explanation,position) as (values
('greetings-and-goodbyes','multiple_choice','Which Mandarin expression means “Hello”?','["谢谢","你好","再见","早上好"]'::jsonb,'Choose the expression used when meeting someone.','"你好"'::jsonb,'你好 means hello.',1),
('greetings-and-goodbyes','multiple_choice','What does 谢谢 mean?','["Goodbye","Thank you","Good morning","Please"]'::jsonb,'It expresses appreciation.','"Thank you"'::jsonb,'谢谢 means thank you.',2),
('greetings-and-goodbyes','multiple_choice','Which phrase means “Good morning”?','["再见","请","早上好","晚上好"]'::jsonb,'Look for the phrase containing 早上, morning.','"早上好"'::jsonb,'早上好 means good morning.',3),
('basic-shi-and-pronouns','multiple_choice','Which Chinese word means “I”?','["你","我","他","她"]'::jsonb,'Choose the first-person singular pronoun.','"我"'::jsonb,'我 means I.',1),
('basic-shi-and-pronouns','multiple_choice','Complete the sentence: 我___学生。','["是","在","有","叫"]'::jsonb,'Use the verb that links a person to a noun identity.','"是"'::jsonb,'我是学生 means I am a student.',2),
('basic-shi-and-pronouns','multiple_choice','Which word means “you”?','["我","你","她","们"]'::jsonb,'This is the second-person pronoun.','"你"'::jsonb,'你 means you.',3),
('introduce-yourself','multiple_choice','Which phrase means “My name is…”?','["我住在","我叫","谢谢","再见"]'::jsonb,'It contains 叫, used for naming.','"我叫"'::jsonb,'我叫… means my name is….',1),
('introduce-yourself','multiple_choice','Which sentence means “I am from India”?','["我住在钦奈。","我来自印度。","我叫安娜。","很高兴认识你。"]'::jsonb,'Find the sentence containing 印度, India.','"我来自印度。"'::jsonb,'我来自印度 means I am from India.',2),
('introduce-yourself','multiple_choice','What does 很高兴认识你 mean?','["Goodbye","Nice to meet you","Thank you","Good morning"]'::jsonb,'It is used when meeting someone.','"Nice to meet you"'::jsonb,'很高兴认识你 means nice to meet you.',3),
('pronouncing-xiexie','listening','Listen to the Mandarin expression and choose what you hear.','["你好","谢谢","请","再见"]'::jsonb,'The target is a common expression of thanks.','"谢谢"'::jsonb,'谢谢 means thank you.',1),
('pronouncing-xiexie','multiple_choice','Which phrase means “Thank you very much”?','["非常感谢","早上好","再见","我叫"]'::jsonb,'It combines 非常 (very) with 感谢 (thanks).','"非常感谢"'::jsonb,'非常感谢 means thank you very much.',2),
('pronouncing-xiexie','multiple_choice','What does 请 mean?','["Please","Student","Goodbye","Coffee"]'::jsonb,'It is used to make a request polite.','"Please"'::jsonb,'请 means please.',3),
('a-short-introduction','multiple_choice','What is the speaker’s name?','["安娜","小美","丽娜","美娜"]'::jsonb,'Look at the words after 我叫.','"小美"'::jsonb,'The passage says 我叫小美.',1),
('a-short-introduction','multiple_choice','Where does Xiaomei live?','["北京","上海","钦奈","东京"]'::jsonb,'Find the place after 我住在.','"钦奈"'::jsonb,'The passage says 我住在钦奈.',2),
('a-short-introduction','multiple_choice','Which language is Xiaomei learning?','["日语","中文","英语","韩语"]'::jsonb,'The last sentence names the language.','"中文"'::jsonb,'The passage says 我在学习中文.',3),
('at-the-cafe','multiple_choice','How do you ask for a cup of coffee politely?','["请给我一杯咖啡。","你好。","谢谢。","我叫小美。"]'::jsonb,'Choose the sentence containing 一杯咖啡.','"请给我一杯咖啡。"'::jsonb,'请给我一杯咖啡 means a cup of coffee, please.',1),
('at-the-cafe','multiple_choice','Which word means “Please”?','["谢谢","请","再见","学生"]'::jsonb,'It is placed before a polite request.','"请"'::jsonb,'请 means please.',2),
('at-the-cafe','multiple_choice','How do you ask “How much is this?”','["你是谁？","这个多少钱？","你住在哪里？","你叫什么名字？"]'::jsonb,'Look for 多少钱, how much money.','"这个多少钱？"'::jsonb,'这个多少钱？ means how much is this?',3)
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,s.exercise_type,s.prompt,s.options,s.hint,s.position
from seed s join public.lessons l on l.language_code='zh' and l.slug=s.slug;

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
('greetings-and-goodbyes',1,'"你好"'::jsonb,'你好 means hello.'),
('greetings-and-goodbyes',2,'"Thank you"'::jsonb,'谢谢 means thank you.'),
('greetings-and-goodbyes',3,'"早上好"'::jsonb,'早上好 means good morning.'),
('basic-shi-and-pronouns',1,'"我"'::jsonb,'我 means I.'),
('basic-shi-and-pronouns',2,'"是"'::jsonb,'我是学生 means I am a student.'),
('basic-shi-and-pronouns',3,'"你"'::jsonb,'你 means you.'),
('introduce-yourself',1,'"我叫"'::jsonb,'我叫… means my name is….'),
('introduce-yourself',2,'"我来自印度。"'::jsonb,'我来自印度 means I am from India.'),
('introduce-yourself',3,'"Nice to meet you"'::jsonb,'很高兴认识你 means nice to meet you.'),
('pronouncing-xiexie',1,'"谢谢"'::jsonb,'谢谢 means thank you.'),
('pronouncing-xiexie',2,'"非常感谢"'::jsonb,'非常感谢 means thank you very much.'),
('pronouncing-xiexie',3,'"Please"'::jsonb,'请 means please.'),
('a-short-introduction',1,'"小美"'::jsonb,'The passage says 我叫小美.'),
('a-short-introduction',2,'"钦奈"'::jsonb,'The passage says 我住在钦奈.'),
('a-short-introduction',3,'"中文"'::jsonb,'The passage says 我在学习中文.'),
('at-the-cafe',1,'"请给我一杯咖啡。"'::jsonb,'请给我一杯咖啡 means a cup of coffee, please.'),
('at-the-cafe',2,'"请"'::jsonb,'请 means please.'),
('at-the-cafe',3,'"这个多少钱？"'::jsonb,'这个多少钱？ means how much is this?')
) as s(slug,position,expected_answer,explanation)
on s.slug=l.slug and s.position=e.position
where l.language_code='zh';
commit;