-- Add a second, hint-supported practice question to the existing French, German,
-- Spanish, Japanese, and Korean starter lessons.
begin;
create temporary table _practice_seed(language_code,slug,prompt,options,hint,expected_answer,explanation) on commit drop as
select * from (values
('fr','greetings-and-goodbyes','Which French phrase is commonly used for “See you later”?','["Bonjour","À bientôt","Merci","Bonsoir"]'::jsonb,'Look for the phrase used when you expect to meet again.','"À bientôt"'::jsonb,'À bientôt means see you soon.'),
('fr','introducing-etre','Which form of être goes with je?','["suis","es","est","sommes"]'::jsonb,'The lesson example begins Je and means I am.','"suis"'::jsonb,'Je suis is the first-person singular form of être.'),
('fr','say-your-name','Which phrase means “Nice to meet you”?','["Enchanté(e).","Au revoir.","Bonne nuit.","S’il vous plaît."]'::jsonb,'Choose the expression used after meeting someone.','"Enchanté(e)."'::jsonb,'Enchanté(e) means pleased or nice to meet you.'),
('fr','pronounce-bonjour','Which greeting is used in the evening?','["Bonjour","Bonsoir","Salut","Merci"]'::jsonb,'The word begins with bon and refers to the evening.','"Bonsoir"'::jsonb,'Bonsoir is the common evening greeting.'),
('fr','a-short-introduction','Which language is Lina learning?','["Français","Allemand","Japonais","Arabe"]'::jsonb,'Find the language named in the passage.','"Français"'::jsonb,'The passage identifies French as the language Lina is learning.'),
('fr','at-the-cafe','Which phrase means “The bill, please”?','["L’addition, s’il vous plaît.","Un café, merci.","Bonjour, madame.","À bientôt."]'::jsonb,'Choose the phrase used to ask for the bill.','"L’addition, s’il vous plaît."'::jsonb,'L’addition, s’il vous plaît means the bill, please.'),
('de','greetings-and-goodbyes','Which German phrase is an informal goodbye?','["Guten Morgen","Tschüss","Guten Tag","Guten Abend"]'::jsonb,'Choose the casual farewell from the lesson.','"Tschüss"'::jsonb,'Tschüss is an informal way to say bye.'),
('de','introducing-sein','Which form of sein goes with du?','["bin","bist","ist","sind"]'::jsonb,'The lesson gives the form used with du.','"bist"'::jsonb,'Du bist is the second-person singular form of sein.'),
('de','introduce-yourself','Which phrase means “I come from India”?','["Ich wohne in Indien.","Ich komme aus Indien.","Ich heiße Indien.","Ich bin Indien."]'::jsonb,'Look for the phrase used to state origin.','"Ich komme aus Indien."'::jsonb,'Ich komme aus Indien means I come from India.'),
('de','pronounce-danke','What can Bitte mean in a polite exchange?','["Please / You are welcome","Good night","My name is","See you later"]'::jsonb,'The lesson explains two common meanings of this word.','"Please / You are welcome"'::jsonb,'Bitte can mean please or you are welcome.'),
('de','a-short-introduction','Which languages does Lena learn?','["Deutsch und Englisch","Deutsch und Französisch","Englisch und Spanisch","Italienisch und Deutsch"]'::jsonb,'Find the sentence beginning Ich lerne.','"Deutsch und Englisch"'::jsonb,'The passage says Ich lerne Deutsch und Englisch.'),
('de','at-the-bakery','What does Was kostet das? mean?','["Where is the bakery?","How much does that cost?","I would like bread.","Thank you very much."]'::jsonb,'This is the question used to ask about a price.','"How much does that cost?"'::jsonb,'Was kostet das? asks how much something costs.'),
('es','greetings-and-goodbyes','Which Spanish phrase means “Good afternoon”?','["Buenos días","Buenas tardes","Buenas noches","Hasta luego"]'::jsonb,'It is the greeting used after the morning and before evening.','"Buenas tardes"'::jsonb,'Buenas tardes means good afternoon.'),
('es','introducing-ser','Which form of ser goes with nosotros?','["soy","eres","es","somos"]'::jsonb,'The lesson example says Somos amigos.','"somos"'::jsonb,'Somos is the nosotros form of ser.'),
('es','introduce-yourself','Which phrase means “I live in Chennai”?','["Soy de Chennai.","Vivo en Chennai.","Me llamo Chennai.","Estudio Chennai."]'::jsonb,'Look for the verb vivir in the first-person form.','"Vivo en Chennai."'::jsonb,'Vivo en Chennai means I live in Chennai.'),
('es','pronounce-gracias','Which phrase means “You are welcome”?','["Gracias","Por favor","De nada","Hasta luego"]'::jsonb,'Choose the polite response to gracias.','"De nada"'::jsonb,'De nada means you are welcome.'),
('es','a-short-introduction','Which country is Sofía from?','["España","México","India","Chile"]'::jsonb,'Find the phrase Soy de in the passage.','"México"'::jsonb,'The passage says Soy de México.'),
('es','at-the-cafe','How do you ask “How much does it cost?”','["¿Cuánto cuesta?","¿Cómo te llamas?","¿Dónde vives?","¿Qué estudias?"]'::jsonb,'Choose the question used to ask the price.','"¿Cuánto cuesta?"'::jsonb,'¿Cuánto cuesta? means how much does it cost.'),
('ja','greetings-and-goodbyes','Which Japanese phrase is a casual “See you”?','["こんばんは","またね","さようなら","おはようございます"]'::jsonb,'Choose the friendly informal farewell.','"またね"'::jsonb,'またね is a casual way to say see you.'),
('ja','basic-wa-and-desu','How is は pronounced when it marks the topic?','["ha","wa","he","o"]'::jsonb,'The written hiragana changes pronunciation in this grammatical use.','"wa"'::jsonb,'The topic particle は is pronounced wa.'),
('ja','introduce-yourself','Which phrase is used when meeting someone for the first time?','["はじめまして。","またね。","こんばんは。","ありがとう。"]'::jsonb,'Choose the first-meeting greeting.','"はじめまして。"'::jsonb,'はじめまして is used at a first meeting.'),
('ja','pronouncing-arigatou','What is notable about the final vowel in ありがとう?','["It is held longer","It is silent","It becomes an English r","It is always whispered"]'::jsonb,'The lesson explains the romanisation arigatō.','"It is held longer"'::jsonb,'The final o sound is held a little longer.'),
('ja','a-short-introduction','What is Yuki’s occupation in the passage?','["先生","学生","医者","会社員"]'::jsonb,'Look at the final sentence がくせいです.','"学生"'::jsonb,'がくせいです means I am a student.'),
('ja','at-the-cafe','Which Japanese phrase asks “How much is it?”','["いくらですか。","お願いします。","こんにちは。","おやすみなさい。"]'::jsonb,'Choose the price question from the café lesson.','"いくらですか。"'::jsonb,'いくらですか asks how much something costs.'),
('ko','greetings-and-goodbyes','Which goodbye is used when you are leaving and the other person stays?','["안녕히 가세요","안녕히 계세요","안녕하세요","감사합니다"]'::jsonb,'The lesson distinguishes the person leaving from the person staying.','"안녕히 계세요"'::jsonb,'안녕히 계세요 is said when you leave and the other person stays.'),
('ko','basic-eun-neun-and-imnida','Which particle follows a noun ending in a consonant to mark the topic?','["는","은","를","에"]'::jsonb,'The example 학생 ends in a consonant.','"은"'::jsonb,'Use 은 after a consonant-ending syllable.'),
('ko','introduce-yourself','Which sentence means “I came from India”?','["저는 아나입니다.","인도에서 왔습니다.","만나서 반갑습니다.","커피 주세요."]'::jsonb,'Look for 인도, the Korean word for India.','"인도에서 왔습니다."'::jsonb,'인도에서 왔습니다 means I came from India.'),
('ko','pronouncing-gamsahamnida','Which Korean phrase means “It is okay / No problem”?','["감사합니다","고맙습니다","괜찮아요","안녕하세요"]'::jsonb,'The lesson includes this as a natural response.','"괜찮아요"'::jsonb,'괜찮아요 means it is okay or no problem.'),
('ko','a-short-introduction','What is Yuna’s name in the passage?','["아나","유나","미나","수진"]'::jsonb,'Look at the sentence 저는 ___입니다.','"유나"'::jsonb,'The passage says 저는 유나입니다.'),
('ko','at-the-cafe','How do you ask “How much is it?” in Korean?','["얼마예요?","커피 주세요.","안녕하세요.","감사합니다."]'::jsonb,'Choose the price question from the café lesson.','"얼마예요?"'::jsonb,'얼마예요? means how much is it.')
) as seed_rows(language_code,slug,prompt,options,hint,expected_answer,explanation);

insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,'multiple_choice',s.prompt,s.options,s.hint,2
from _practice_seed s join public.lessons l on l.language_code=s.language_code and l.slug=s.slug
where not exists(select 1 from public.lesson_exercises e where e.lesson_id=l.id and e.position=2);

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from _practice_seed s join public.lessons l on l.language_code=s.language_code and l.slug=s.slug
join public.lesson_exercises e on e.lesson_id=l.id and e.position=2;

commit;