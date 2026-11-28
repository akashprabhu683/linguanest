-- LinguaNest Phase 10: German elementary (A2-oriented) content pack.
begin;
insert into public.lessons
(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('de','vocabulary','travel-and-transport','elementary','Travel and transport','Learn common transport words and buy a ticket.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
jsonb_build_object('heading','Name ways to travel','body','Der Zug means the train, der Bus means the bus, das Fahrrad means the bicycle, and das Flugzeug means the aeroplane. Learn each noun with its article.','examples',jsonb_build_array(jsonb_build_object('target','der Zug','translation','the train'),jsonb_build_object('target','der Bus','translation','the bus'),jsonb_build_object('target','das Fahrrad','translation','the bicycle'))),
jsonb_build_object('heading','Buy a ticket','body','Eine Fahrkarte means a ticket. Einmal nach Berlin, bitte means one ticket to Berlin, please.','examples',jsonb_build_array(jsonb_build_object('target','Eine Fahrkarte, bitte.','translation','One ticket, please.'),jsonb_build_object('target','Wann fährt der Zug?','translation','When does the train leave?'),jsonb_build_object('target','Der Zug fährt um neun Uhr.','translation','The train leaves at nine.')))))),
('de','grammar','modal-verbs-koennen-und-muessen','elementary','Modal verbs können and müssen','Use können for ability and müssen for necessity.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
jsonb_build_object('heading','Express ability','body','Können means can or be able to. The conjugated modal verb takes the second position, while the main verb stays in the infinitive at the end.','examples',jsonb_build_array(jsonb_build_object('target','Ich kann Deutsch sprechen.','translation','I can speak German.'),jsonb_build_object('target','Kannst du mir helfen?','translation','Can you help me?'))),
jsonb_build_object('heading','Express necessity','body','Müssen means must or have to. It follows the same sentence pattern: the modal verb is conjugated and the main verb remains at the end.','examples',jsonb_build_array(jsonb_build_object('target','Wir müssen jetzt gehen.','translation','We have to go now.'),jsonb_build_object('target','Sie muss heute lernen.','translation','She has to study today.')))))),
('de','sentence-formation','make-plans-and-invitations','elementary','Make plans and invitations','Invite someone and arrange a time to meet.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
jsonb_build_object('heading','Invite someone','body','Hast du Lust, …? is a friendly way to ask whether someone feels like doing something. The infinitive commonly appears at the end.','examples',jsonb_build_array(jsonb_build_object('target','Hast du Lust, ins Kino zu gehen?','translation','Would you like to go to the cinema?'),jsonb_build_object('target','Möchtest du Kaffee trinken?','translation','Would you like to drink coffee?'))),
jsonb_build_object('heading','Agree on a time','body','Am Samstag means on Saturday. Um sechs Uhr means at six o’clock. Use Passt das? to ask whether a suggested time works.','examples',jsonb_build_array(jsonb_build_object('target','Treffen wir uns am Samstag?','translation','Shall we meet on Saturday?'),jsonb_build_object('target','Um sechs Uhr. Passt das?','translation','At six. Does that work?')))))),
('de','pronunciation','long-and-short-german-vowels','elementary','Long and short German vowels','Notice how vowel length can distinguish German words.',8,2,true,
jsonb_build_object('sections',jsonb_build_array(
jsonb_build_object('heading','Hear vowel length','body','German vowels may be long or short. A vowel followed by h is often long, and a doubled vowel is usually long. A vowel before a doubled consonant is often short. These are useful patterns, not a complete list of spelling rules.'),
jsonb_build_object('heading','Compare examples','body','Staat has a long a, while Stadt has a short a. Beet has a long e, while Bett has a short e. Practise listening as well as reading.','examples',jsonb_build_array(jsonb_build_object('target','Staat','translation','state (long a)'),jsonb_build_object('target','Stadt','translation','city (short a)'),jsonb_build_object('target','Beet','translation','garden bed (long e)'),jsonb_build_object('target','Bett','translation','bed (short e)')))))),
('de','reading-comprehension','read-a-weekend-plan','elementary','Read a weekend plan','Understand a short plan for a weekend with friends.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
jsonb_build_object('heading','Read the passage','body','Am Samstag fährt Lena mit dem Zug nach München. Dort trifft sie ihren Freund Paul. Sie gehen zusammen in ein Museum und essen danach in einem kleinen Restaurant. Am Sonntag bleibt Lena zu Hause und liest ein Buch.'),
jsonb_build_object('heading','Understand the details','body','On Saturday, Lena travels by train to Munich and meets her friend Paul. They visit a museum and then eat at a small restaurant. On Sunday, she stays home and reads a book.','examples',jsonb_build_array(jsonb_build_object('target','mit dem Zug','translation','by train'),jsonb_build_object('target','ein Museum','translation','a museum'),jsonb_build_object('target','zu Hause','translation','at home')))))),
('de','everyday-conversations','at-the-doctors','elementary','At the doctor’s','Describe a simple symptom and understand basic advice.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
jsonb_build_object('heading','Describe how you feel','body','Mir geht es nicht gut means I do not feel well. Ich habe Kopfschmerzen means I have a headache. Use Ich habe Schmerzen in… to describe pain in a place.'),
jsonb_build_object('heading','Understand simple advice','body','Sie sollten sich ausruhen means you should rest. Bitte trinken Sie Wasser means please drink water. These are language-learning examples, not medical advice.','examples',jsonb_build_array(jsonb_build_object('target','Mir geht es nicht gut.','translation','I do not feel well.'),jsonb_build_object('target','Ich habe Kopfschmerzen.','translation','I have a headache.'),jsonb_build_object('target','Sie sollten sich ausruhen.','translation','You should rest.'))))));

create temporary table _de_elementary_seed(slug,position,prompt,options,hint,expected_answer,explanation) on commit drop as
select * from (values
('travel-and-transport',1,'What does der Zug mean?','["the bus","the train","the bicycle","the aeroplane"]'::jsonb,'It is a common form of rail transport.','"the train"'::jsonb,'Der Zug means the train.'),
('travel-and-transport',2,'How do you say “One ticket, please”?','["Eine Fahrkarte, bitte.","Guten Morgen.","Wo wohnen Sie?","Ich bin müde."]'::jsonb,'Fahrkarte is the German word for ticket.','"Eine Fahrkarte, bitte."'::jsonb,'Eine Fahrkarte, bitte means one ticket, please.'),
('travel-and-transport',3,'What does Wann fährt der Zug? ask?','["Where is the station?","When does the train leave?","How much is the ticket?","Which bus is this?"]'::jsonb,'Wann asks when.','"When does the train leave?"'::jsonb,'Wann fährt der Zug? means when does the train leave?'),
('modal-verbs-koennen-und-muessen',1,'Choose the correct sentence: “I can speak German.”','["Ich muss Deutsch sprechen.","Ich kann Deutsch sprechen.","Ich Deutsch kann sprechen.","Ich spreche kann Deutsch."]'::jsonb,'The modal verb is conjugated and the infinitive goes at the end.','"Ich kann Deutsch sprechen."'::jsonb,'Ich kann Deutsch sprechen means I can speak German.'),
('modal-verbs-koennen-und-muessen',2,'What does müssen express?','["Ability","Necessity or obligation","A past event","A question"]'::jsonb,'It is similar to “must” or “have to”.','"Necessity or obligation"'::jsonb,'Müssen expresses necessity or obligation.'),
('modal-verbs-koennen-und-muessen',3,'Complete: Wir ___ jetzt gehen.','["kann","müssen","musst","könnt"]'::jsonb,'Wir takes the plural form müssen.','"müssen"'::jsonb,'Wir müssen jetzt gehen means we have to go now.'),
('make-plans-and-invitations',1,'Which phrase means “Would you like to go to the cinema?”','["Hast du Lust, ins Kino zu gehen?","Ich bin im Kino.","Wo ist das Kino?","Das Kino ist groß."]'::jsonb,'Look for the invitation phrase with ins Kino.','"Hast du Lust, ins Kino zu gehen?"'::jsonb,'Hast du Lust, ins Kino zu gehen? is a friendly invitation.'),
('make-plans-and-invitations',2,'What does am Samstag mean?','["On Sunday","On Saturday","At six o’clock","Next month"]'::jsonb,'Samstag is the sixth day in the common German week naming.','"On Saturday"'::jsonb,'Am Samstag means on Saturday.'),
('make-plans-and-invitations',3,'What does Passt das? mean in arranging a meeting?','["Where is it?","Does that work?","What time is it?","Who is coming?"]'::jsonb,'It checks whether a suggested time is suitable.','"Does that work?"'::jsonb,'Passt das? asks whether the plan or time works.'),
('long-and-short-german-vowels',1,'Which word has a long a vowel in the lesson?','["Stadt","Staat","Bett","Bus"]'::jsonb,'It is contrasted with Stadt.','"Staat"'::jsonb,'Staat has a long a vowel.'),
('long-and-short-german-vowels',2,'Which word means “bed”?','["Beet","Bett","Staat","Stadt"]'::jsonb,'It has a short e vowel and a doubled consonant.','"Bett"'::jsonb,'Bett means bed.'),
('long-and-short-german-vowels',3,'What is a common spelling clue for a long German vowel?','["A doubled consonant after it","A following h or doubled vowel","It is always at the end","It is always unstressed"]'::jsonb,'The lesson gives examples with h and doubled vowels.','"A following h or doubled vowel"'::jsonb,'A following h or doubled vowel often indicates a long vowel.'),
('read-a-weekend-plan',1,'How does Lena travel to Munich?','["By bus","By car","By train","By bicycle"]'::jsonb,'Find the phrase mit dem Zug.','"By train"'::jsonb,'Mit dem Zug means by train.'),
('read-a-weekend-plan',2,'Who does Lena meet?','["Her teacher","Her friend Paul","Her sister","Her neighbour"]'::jsonb,'Find the name after trifft sie ihren Freund.','"Her friend Paul"'::jsonb,'The passage says she meets her friend Paul.'),
('read-a-weekend-plan',3,'What does Lena do on Sunday?','["Visits a museum","Works at a restaurant","Stays home and reads","Travels to Berlin"]'::jsonb,'Look at the final sentence.','"Stays home and reads"'::jsonb,'On Sunday Lena stays home and reads a book.'),
('at-the-doctors',1,'What does Ich habe Kopfschmerzen mean?','["I have a headache.","I have a ticket.","I am hungry.","I feel cold."]'::jsonb,'Kopf means head and Schmerzen means pain.','"I have a headache."'::jsonb,'Ich habe Kopfschmerzen means I have a headache.'),
('at-the-doctors',2,'Which phrase means “I do not feel well”?','["Mir geht es nicht gut.","Guten Appetit.","Ich bin Student.","Bis morgen."]'::jsonb,'It begins with Mir geht es.','"Mir geht es nicht gut."'::jsonb,'Mir geht es nicht gut means I do not feel well.'),
('at-the-doctors',3,'What does Sie sollten sich ausruhen mean?','["You should rest.","You should run.","You should leave.","You should eat now."]'::jsonb,'Ausruhen means to rest.','"You should rest."'::jsonb,'Sie sollten sich ausruhen means you should rest.')
) as rows(slug,position,prompt,options,hint,expected_answer,explanation);

insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,'multiple_choice',s.prompt,s.options,s.hint,s.position
from _de_elementary_seed s join public.lessons l on l.language_code='de' and l.slug=s.slug;

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from _de_elementary_seed s
join public.lessons l on l.language_code='de' and l.slug=s.slug
join public.lesson_exercises e on e.lesson_id=l.id and e.position=s.position;
commit;