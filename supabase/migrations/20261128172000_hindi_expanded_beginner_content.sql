-- LinguaNest: Hindi beginner content pack (six categories, three exercises each)
begin;
insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('hi','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn everyday Hindi greetings, thanks, and farewells.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Greet someone','body','नमस्ते is a polite greeting used when meeting someone. सुप्रभात means good morning; नमस्कार is another respectful greeting.'),
 jsonb_build_object('heading','Say thanks and goodbye','body','धन्यवाद means thank you. अलविदा is a way to say goodbye.','examples',jsonb_build_array(
 jsonb_build_object('target','नमस्ते','translation','Hello / Greetings.'),
 jsonb_build_object('target','सुप्रभात','translation','Good morning.'),
 jsonb_build_object('target','धन्यवाद','translation','Thank you.'),
 jsonb_build_object('target','अलविदा','translation','Goodbye.')
 ))))),
('hi','grammar','basic-pronouns-and-hai','beginner','Using मैं and है / हूँ','Use simple Hindi pronouns and the correct present-tense form of होना.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Choose a pronoun','body','मैं means I. आप is a respectful you. वह means he, she, or that person depending on context.'),
 jsonb_build_object('heading','Use हूँ and है','body','Use हूँ with मैं: मैं छात्र हूँ. Use है with वह: वह छात्र है. The noun छात्र is masculine; छात्रा is the feminine form.','examples',jsonb_build_array(
 jsonb_build_object('target','मैं छात्र हूँ।','translation','I am a male student.'),
 jsonb_build_object('target','मैं छात्रा हूँ।','translation','I am a female student.'),
 jsonb_build_object('target','वह शिक्षक है।','translation','He / She is a teacher.')
 ))))),
('hi','sentence-formation','introduce-yourself','beginner','Introduce yourself','Build a short Hindi introduction with your name and country.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','मेरा नाम… है means My name is…. Add your name between नाम and है.'),
 jsonb_build_object('heading','Say where you are from','body','मैं भारत से हूँ means I am from India. आपसे मिलकर खुशी हुई means nice to meet you.','examples',jsonb_build_array(
 jsonb_build_object('target','मेरा नाम अनया है।','translation','My name is Anaya.'),
 jsonb_build_object('target','मैं भारत से हूँ।','translation','I am from India.'),
 jsonb_build_object('target','आपसे मिलकर खुशी हुई।','translation','Nice to meet you.')
 ))))),
('hi','pronunciation','pronouncing-dhanyavaad','beginner','Pronouncing धन्यवाद','Practise a common Hindi expression of thanks.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say धन्यवाद','body','धन्यवाद means thank you. A learning transliteration is dhanyavaad; pay attention to the aspirated ध sound and the long final vowel.'),
 jsonb_build_object('heading','Use polite expressions','body','बहुत धन्यवाद means thank you very much. कृपया means please.','examples',jsonb_build_array(
 jsonb_build_object('target','धन्यवाद','translation','Thank you.'),
 jsonb_build_object('target','बहुत धन्यवाद','translation','Thank you very much.'),
 jsonb_build_object('target','कृपया','translation','Please.')
 ))))),
('hi','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short Hindi passage and identify personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','नमस्ते। मेरा नाम रिया है। मैं चेन्नई में रहती हूँ। मैं हिंदी सीखती हूँ।'),
 jsonb_build_object('heading','Understand the meaning','body','Hello. My name is Riya. I live in Chennai. I am learning Hindi. The passage uses feminine verb forms for Riya.','examples',jsonb_build_array(
 jsonb_build_object('target','मेरा नाम रिया है।','translation','My name is Riya.'),
 jsonb_build_object('target','मैं चेन्नई में रहती हूँ।','translation','I live in Chennai.'),
 jsonb_build_object('target','मैं हिंदी सीखती हूँ।','translation','I am learning Hindi.')
 ))))),
('hi','everyday-conversations','at-the-cafe','beginner','At the café','Order tea politely and ask for the price in Hindi.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Order politely','body','एक चाय दीजिए means please give me one tea. कृपया can also be used for please.'),
 jsonb_build_object('heading','Ask the price','body','यह कितने का है? means how much does this cost?','examples',jsonb_build_array(
 jsonb_build_object('target','एक चाय दीजिए।','translation','One tea, please.'),
 jsonb_build_object('target','कृपया।','translation','Please.'),
 jsonb_build_object('target','यह कितने का है?','translation','How much does this cost?')
 )))));

with seed(slug,exercise_type,prompt,options,hint,expected_answer,explanation,position) as (values
('greetings-and-goodbyes','multiple_choice','Which Hindi expression is a polite greeting?','["धन्यवाद","नमस्ते","अलविदा","कृपया"]'::jsonb,'Choose the expression used when meeting someone.','"नमस्ते"'::jsonb,'नमस्ते is a polite Hindi greeting.',1),
('greetings-and-goodbyes','multiple_choice','What does धन्यवाद mean?','["Goodbye","Thank you","Good morning","Please"]'::jsonb,'It is used to express appreciation.','"Thank you"'::jsonb,'धन्यवाद means thank you.',2),
('greetings-and-goodbyes','multiple_choice','Which phrase means “Good morning”?','["सुप्रभात","अलविदा","नमस्ते","कृपया"]'::jsonb,'Look for the expression used in the morning.','"सुप्रभात"'::jsonb,'सुप्रभात means good morning.',3),
('basic-pronouns-and-hai','multiple_choice','Which Hindi pronoun means “I”?','["आप","वह","मैं","हम"]'::jsonb,'Choose the first-person singular pronoun.','"मैं"'::jsonb,'मैं means I.',1),
('basic-pronouns-and-hai','multiple_choice','Complete the sentence: मैं छात्र ___।','["है","हूँ","हो","हैं"]'::jsonb,'With मैं, use the first-person form of होना.','"हूँ"'::jsonb,'मैं छात्र हूँ means I am a student.',2),
('basic-pronouns-and-hai','multiple_choice','Which word is a respectful way to say “you”?','["मैं","आप","वह","यह"]'::jsonb,'This pronoun is used politely.','"आप"'::jsonb,'आप is a respectful form of you.',3),
('introduce-yourself','multiple_choice','Which phrase means “My name is…”?','["मेरा नाम","मैं भारत","धन्यवाद","सुप्रभात"]'::jsonb,'It includes the word नाम, meaning name.','"मेरा नाम"'::jsonb,'मेरा नाम means my name.',1),
('introduce-yourself','multiple_choice','Which sentence means “I am from India”?','["मैं चेन्नई में रहती हूँ।","मैं भारत से हूँ।","मेरा नाम अनया है।","आपसे मिलकर खुशी हुई।"]'::jsonb,'Find the sentence containing भारत, India.','"मैं भारत से हूँ।"'::jsonb,'मैं भारत से हूँ means I am from India.',2),
('introduce-yourself','multiple_choice','What does आपसे मिलकर खुशी हुई mean?','["Goodbye","Nice to meet you","Thank you","Good morning"]'::jsonb,'It is used when meeting someone.','"Nice to meet you"'::jsonb,'आपसे मिलकर खुशी हुई means nice to meet you.',3),
('pronouncing-dhanyavaad','listening','Listen to the Hindi expression and choose what you hear.','["नमस्ते","धन्यवाद","कृपया","अलविदा"]'::jsonb,'The target is the expression used to say thank you.','"धन्यवाद"'::jsonb,'धन्यवाद means thank you.',1),
('pronouncing-dhanyavaad','multiple_choice','Which phrase means “Thank you very much”?','["बहुत धन्यवाद","सुप्रभात","कृपया","अलविदा"]'::jsonb,'It adds बहुत, meaning very or a lot.','"बहुत धन्यवाद"'::jsonb,'बहुत धन्यवाद means thank you very much.',2),
('pronouncing-dhanyavaad','multiple_choice','What does कृपया mean?','["Please","Goodbye","Student","Tea"]'::jsonb,'It is used to make a request polite.','"Please"'::jsonb,'कृपया means please.',3),
('a-short-introduction','multiple_choice','What is the speaker’s name?','["अनया","रिया","मीना","लता"]'::jsonb,'Look at the words after मेरा नाम.','"रिया"'::jsonb,'The passage says मेरा नाम रिया है.',1),
('a-short-introduction','multiple_choice','Where does Riya live?','["दिल्ली","मुंबई","चेन्नई","जयपुर"]'::jsonb,'Find the city in the second sentence.','"चेन्नई"'::jsonb,'The passage says मैं चेन्नई में रहती हूँ.',2),
('a-short-introduction','multiple_choice','Which language is Riya learning?','["तमिल","अंग्रेज़ी","हिंदी","जापानी"]'::jsonb,'The last sentence names the language.','"हिंदी"'::jsonb,'The passage says मैं हिंदी सीखती हूँ.',3),
('at-the-cafe','multiple_choice','How do you order one tea politely?','["एक चाय दीजिए।","नमस्ते।","धन्यवाद।","मेरा नाम रिया है।"]'::jsonb,'Choose the phrase with चाय and दीजिए.','"एक चाय दीजिए।"'::jsonb,'एक चाय दीजिए means one tea, please.',1),
('at-the-cafe','multiple_choice','Which word means “Please”?','["कृपया","कितने","धन्यवाद","अलविदा"]'::jsonb,'It is the polite request word.','"कृपया"'::jsonb,'कृपया means please.',2),
('at-the-cafe','multiple_choice','How do you ask “How much does this cost?”','["यह कहाँ है?","यह कितने का है?","आप कौन हैं?","आपका नाम क्या है?"]'::jsonb,'Look for कितने का, asking about price.','"यह कितने का है?"'::jsonb,'यह कितने का है? means how much does this cost?',3)
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,s.exercise_type,s.prompt,s.options,s.hint,s.position
from seed s join public.lessons l on l.language_code='hi' and l.slug=s.slug;

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
('greetings-and-goodbyes',1,'"नमस्ते"'::jsonb,'नमस्ते is a polite Hindi greeting.'),
('greetings-and-goodbyes',2,'"Thank you"'::jsonb,'धन्यवाद means thank you.'),
('greetings-and-goodbyes',3,'"सुप्रभात"'::jsonb,'सुप्रभात means good morning.'),
('basic-pronouns-and-hai',1,'"मैं"'::jsonb,'मैं means I.'),
('basic-pronouns-and-hai',2,'"हूँ"'::jsonb,'मैं छात्र हूँ means I am a student.'),
('basic-pronouns-and-hai',3,'"आप"'::jsonb,'आप is a respectful form of you.'),
('introduce-yourself',1,'"मेरा नाम"'::jsonb,'मेरा नाम means my name.'),
('introduce-yourself',2,'"मैं भारत से हूँ।"'::jsonb,'मैं भारत से हूँ means I am from India.'),
('introduce-yourself',3,'"Nice to meet you"'::jsonb,'आपसे मिलकर खुशी हुई means nice to meet you.'),
('pronouncing-dhanyavaad',1,'"धन्यवाद"'::jsonb,'धन्यवाद means thank you.'),
('pronouncing-dhanyavaad',2,'"बहुत धन्यवाद"'::jsonb,'बहुत धन्यवाद means thank you very much.'),
('pronouncing-dhanyavaad',3,'"Please"'::jsonb,'कृपया means please.'),
('a-short-introduction',1,'"रिया"'::jsonb,'The passage says मेरा नाम रिया है.'),
('a-short-introduction',2,'"चेन्नई"'::jsonb,'The passage says मैं चेन्नई में रहती हूँ.'),
('a-short-introduction',3,'"हिंदी"'::jsonb,'The passage says मैं हिंदी सीखती हूँ.'),
('at-the-cafe',1,'"एक चाय दीजिए।"'::jsonb,'एक चाय दीजिए means one tea, please.'),
('at-the-cafe',2,'"कृपया"'::jsonb,'कृपया means please.'),
('at-the-cafe',3,'"यह कितने का है?"'::jsonb,'यह कितने का है? means how much does this cost?')
) as s(slug,position,expected_answer,explanation)
on s.slug=l.slug and s.position=e.position
where l.language_code='hi';
commit;