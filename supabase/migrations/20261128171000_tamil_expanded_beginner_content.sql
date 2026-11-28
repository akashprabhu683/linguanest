-- LinguaNest: Tamil beginner content pack (six categories, three exercises each)
begin;
insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('ta','vocabulary','greetings-and-goodbyes','beginner','Greetings and goodbyes','Learn common Tamil greetings, thanks, and farewells.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Start a conversation','body','வணக்கம் (vaṇakkam) is a respectful, widely used hello. காலை வணக்கம் means good morning.'),
 jsonb_build_object('heading','Be polite','body','நன்றி means thank you. போய் வருகிறேன் is a polite way to say I am leaving and will return.','examples',jsonb_build_array(
 jsonb_build_object('target','வணக்கம்','translation','Hello / Greetings.'),
 jsonb_build_object('target','காலை வணக்கம்','translation','Good morning.'),
 jsonb_build_object('target','நன்றி','translation','Thank you.'),
 jsonb_build_object('target','போய் வருகிறேன்','translation','I will leave and return (polite farewell).')
 ))))),
('ta','grammar','basic-pronouns-and-sentences','beginner','Basic pronouns and sentences','Use simple Tamil pronouns and noun-based statements.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Use personal pronouns','body','நான் means I. நீங்கள் is a respectful you. அவர் is a respectful he or she.'),
 jsonb_build_object('heading','Build a simple statement','body','Tamil often places the subject before the description. நான் மாணவர் means I am a student. The present-tense English verb am is not written as a separate word here.','examples',jsonb_build_array(
 jsonb_build_object('target','நான் மாணவர்','translation','I am a student.'),
 jsonb_build_object('target','நீங்கள் ஆசிரியர்','translation','You are a teacher.'),
 jsonb_build_object('target','அவர் மருத்துவர்','translation','He / She is a doctor.')
 ))))),
('ta','sentence-formation','introduce-yourself','beginner','Introduce yourself','Create a short introduction with your name and where you are from.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say your name','body','என் பெயர்… means My name is…. Add your name after the phrase.'),
 jsonb_build_object('heading','Say where you are from','body','நான் இந்தியாவிலிருந்து வருகிறேன் means I come from India.','examples',jsonb_build_array(
 jsonb_build_object('target','என் பெயர் அருண்.','translation','My name is Arun.'),
 jsonb_build_object('target','நான் இந்தியாவிலிருந்து வருகிறேன்.','translation','I come from India.'),
 jsonb_build_object('target','உங்களைச் சந்தித்ததில் மகிழ்ச்சி.','translation','Nice to meet you.')
 ))))),
('ta','pronunciation','pronouncing-nandri','beginner','Pronouncing நன்றி','Practise a common Tamil expression of thanks.',5,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Say நன்றி','body','நன்றி means thank you. A rough learning aid is nandri; listen to the Tamil sounds rather than relying only on romanisation.'),
 jsonb_build_object('heading','Use it in a polite exchange','body','மிக்க நன்றி means thank you very much. தயவு செய்து means please.','examples',jsonb_build_array(
 jsonb_build_object('target','நன்றி','translation','Thank you.'),
 jsonb_build_object('target','மிக்க நன்றி','translation','Thank you very much.'),
 jsonb_build_object('target','தயவு செய்து','translation','Please.')
 ))))),
('ta','reading-comprehension','a-short-introduction','beginner','A short introduction','Read a short Tamil passage and identify basic personal information.',7,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','வணக்கம். என் பெயர் மீனா. நான் சென்னையில் வசிக்கிறேன். நான் தமிழ் கற்கிறேன்.'),
 jsonb_build_object('heading','Understand the meaning','body','Hello. My name is Meena. I live in Chennai. I am learning Tamil.','examples',jsonb_build_array(
 jsonb_build_object('target','என் பெயர் மீனா.','translation','My name is Meena.'),
 jsonb_build_object('target','நான் சென்னையில் வசிக்கிறேன்.','translation','I live in Chennai.'),
 jsonb_build_object('target','நான் தமிழ் கற்கிறேன்.','translation','I am learning Tamil.')
 ))))),
('ta','everyday-conversations','at-the-cafe','beginner','At the café','Order a drink and ask a simple question in Tamil.',6,1,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Order politely','body','ஒரு காபி வேண்டும் means I would like a coffee. தயவுசெய்து adds please.'),
 jsonb_build_object('heading','Ask the price','body','இது எவ்வளவு? means How much is this?','examples',jsonb_build_array(
 jsonb_build_object('target','ஒரு காபி வேண்டும்.','translation','I would like a coffee.'),
 jsonb_build_object('target','தயவுசெய்து.','translation','Please.'),
 jsonb_build_object('target','இது எவ்வளவு?','translation','How much is this?')
 )))));

with seed(slug,exercise_type,prompt,options,hint,expected_answer,explanation,position) as (values
('greetings-and-goodbyes','multiple_choice','Which Tamil word is a respectful greeting?','["நன்றி","வணக்கம்","போய் வருகிறேன்","மன்னிக்கவும்"]'::jsonb,'Choose the expression used to begin a polite conversation.','"வணக்கம்"'::jsonb,'வணக்கம் is a respectful and widely used greeting.',1),
('greetings-and-goodbyes','multiple_choice','What does நன்றி mean?','["Hello","Thank you","Good morning","Goodbye"]'::jsonb,'It is used to show appreciation.','"Thank you"'::jsonb,'நன்றி means thank you.',2),
('greetings-and-goodbyes','multiple_choice','Which phrase means “Good morning”?','["காலை வணக்கம்","மிக்க நன்றி","தயவு செய்து","இது எவ்வளவு?"]'::jsonb,'Look for the word காலை, meaning morning.','"காலை வணக்கம்"'::jsonb,'காலை வணக்கம் means good morning.',3),
('basic-pronouns-and-sentences','multiple_choice','Which Tamil pronoun means “I”?','["நீங்கள்","அவர்","நான்","அது"]'::jsonb,'Choose the first-person singular pronoun.','"நான்"'::jsonb,'நான் means I.',1),
('basic-pronouns-and-sentences','multiple_choice','Complete the meaning: நான் மாணவர்.','["I am a student.","You are a teacher.","She is a doctor.","I live in Chennai."]'::jsonb,'நான் means I; மாணவர் means student.','"I am a student."'::jsonb,'நான் மாணவர் means I am a student.',2),
('basic-pronouns-and-sentences','multiple_choice','Which word is a respectful way to say “you”?','["நான்","நீங்கள்","அவர்","பெயர்"]'::jsonb,'This pronoun is polite and commonly used with respect.','"நீங்கள்"'::jsonb,'நீங்கள் is a respectful form of you.',3),
('introduce-yourself','multiple_choice','Which phrase means “My name is…”?','["நான் தமிழ்","என் பெயர்","நன்றி","காலை வணக்கம்"]'::jsonb,'The phrase contains the word பெயர், meaning name.','"என் பெயர்"'::jsonb,'என் பெயர் means my name.',1),
('introduce-yourself','multiple_choice','Which sentence says “I come from India”?','["நான் சென்னையில் வசிக்கிறேன்.","நான் இந்தியாவிலிருந்து வருகிறேன்.","என் பெயர் அருண்.","நான் தமிழ் கற்கிறேன்."]'::jsonb,'Find the sentence containing இந்தியா, India.','"நான் இந்தியாவிலிருந்து வருகிறேன்."'::jsonb,'நான் இந்தியாவிலிருந்து வருகிறேன் means I come from India.',2),
('introduce-yourself','multiple_choice','What does உங்களைச் சந்தித்ததில் மகிழ்ச்சி mean?','["Goodbye","Nice to meet you","Thank you","Good morning"]'::jsonb,'It is said when meeting someone.','"Nice to meet you"'::jsonb,'உங்களைச் சந்தித்ததில் மகிழ்ச்சி means nice to meet you.',3),
('pronouncing-nandri','listening','Listen to the Tamil expression and choose what you hear.','["வணக்கம்","நன்றி","தயவு செய்து","மன்னிக்கவும்"]'::jsonb,'The target is a short expression used to thank someone.','"நன்றி"'::jsonb,'நன்றி means thank you.',1),
('pronouncing-nandri','multiple_choice','Which phrase means “Thank you very much”?','["மிக்க நன்றி","காலை வணக்கம்","போய் வருகிறேன்","என் பெயர்"]'::jsonb,'It combines the word for much with thank you.','"மிக்க நன்றி"'::jsonb,'மிக்க நன்றி means thank you very much.',2),
('pronouncing-nandri','multiple_choice','What does தயவு செய்து mean?','["Please","Goodbye","Student","Coffee"]'::jsonb,'It is used to make a request polite.','"Please"'::jsonb,'தயவு செய்து means please.',3),
('a-short-introduction','multiple_choice','What is the speaker’s name in the passage?','["அருண்","மீனா","லீனா","அனா"]'::jsonb,'Look at the sentence after என் பெயர்.','"மீனா"'::jsonb,'The passage says என் பெயர் மீனா.',1),
('a-short-introduction','multiple_choice','Where does Meena live?','["மதுரை","சென்னை","கோவை","டெல்லி"]'::jsonb,'Find the place name after சென்னையில்.','"சென்னை"'::jsonb,'The passage says நான் சென்னையில் வசிக்கிறேன்.',2),
('a-short-introduction','multiple_choice','What is Meena learning?','["ஆங்கிலம்","இந்தி","தமிழ்","கணிதம்"]'::jsonb,'The final sentence names the language.','"தமிழ்"'::jsonb,'The passage says நான் தமிழ் கற்கிறேன்.',3),
('at-the-cafe','multiple_choice','How do you say “I would like a coffee”?','["ஒரு காபி வேண்டும்.","நன்றி.","வணக்கம்.","என் பெயர் மீனா."]'::jsonb,'Choose the phrase containing காபி and வேண்டும்.','"ஒரு காபி வேண்டும்."'::jsonb,'ஒரு காபி வேண்டும் means I would like a coffee.',1),
('at-the-cafe','multiple_choice','Which phrase means “Please”?','["தயவுசெய்து","எவ்வளவு","வணக்கம்","மாணவர்"]'::jsonb,'It is the polite word used when making a request.','"தயவுசெய்து"'::jsonb,'தயவுசெய்து means please.',2),
('at-the-cafe','multiple_choice','How do you ask “How much is this?”','["இது எங்கே?","இது எவ்வளவு?","நீங்கள் யார்?","நன்றி."]'::jsonb,'Look for the phrase containing எவ்வளவு, how much.','"இது எவ்வளவு?"'::jsonb,'இது எவ்வளவு? means how much is this?',3)
)
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,s.exercise_type,s.prompt,s.options,s.hint,s.position
from seed s join public.lessons l on l.language_code='ta' and l.slug=s.slug;

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
join (values
('greetings-and-goodbyes',1,'"வணக்கம்"'::jsonb,'வணக்கம் is a respectful and widely used greeting.'),
('greetings-and-goodbyes',2,'"Thank you"'::jsonb,'நன்றி means thank you.'),
('greetings-and-goodbyes',3,'"காலை வணக்கம்"'::jsonb,'காலை வணக்கம் means good morning.'),
('basic-pronouns-and-sentences',1,'"நான்"'::jsonb,'நான் means I.'),
('basic-pronouns-and-sentences',2,'"I am a student."'::jsonb,'நான் மாணவர் means I am a student.'),
('basic-pronouns-and-sentences',3,'"நீங்கள்"'::jsonb,'நீங்கள் is a respectful form of you.'),
('introduce-yourself',1,'"என் பெயர்"'::jsonb,'என் பெயர் means my name.'),
('introduce-yourself',2,'"நான் இந்தியாவிலிருந்து வருகிறேன்."'::jsonb,'நான் இந்தியாவிலிருந்து வருகிறேன் means I come from India.'),
('introduce-yourself',3,'"Nice to meet you"'::jsonb,'உங்களைச் சந்தித்ததில் மகிழ்ச்சி means nice to meet you.'),
('pronouncing-nandri',1,'"நன்றி"'::jsonb,'நன்றி means thank you.'),
('pronouncing-nandri',2,'"மிக்க நன்றி"'::jsonb,'மிக்க நன்றி means thank you very much.'),
('pronouncing-nandri',3,'"Please"'::jsonb,'தயவு செய்து means please.'),
('a-short-introduction',1,'"மீனா"'::jsonb,'The passage says என் பெயர் மீனா.'),
('a-short-introduction',2,'"சென்னை"'::jsonb,'The passage says நான் சென்னையில் வசிக்கிறேன்.'),
('a-short-introduction',3,'"தமிழ்"'::jsonb,'The passage says நான் தமிழ் கற்கிறேன்.'),
('at-the-cafe',1,'"ஒரு காபி வேண்டும்."'::jsonb,'ஒரு காபி வேண்டும் means I would like a coffee.'),
('at-the-cafe',2,'"தயவுசெய்து"'::jsonb,'தயவுசெய்து means please.'),
('at-the-cafe',3,'"இது எவ்வளவு?"'::jsonb,'இது எவ்வளவு? means how much is this?')
) as s(slug,position,expected_answer,explanation)
on s.slug=l.slug and s.position=e.position
where l.language_code='ta';
commit;