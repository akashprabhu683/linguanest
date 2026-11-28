-- LinguaNest Phase 10: French elementary (A2-oriented) lesson pack.
begin;
insert into public.lessons
(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('fr','vocabulary','food-and-market-shopping','elementary','Food and market shopping','Learn useful food words and quantities for everyday shopping.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Name everyday foods','body','Use un pain for a loaf of bread, une pomme for an apple, du fromage for cheese, and de l’eau for water. French food nouns have grammatical gender, so learn the article with each noun.','examples',jsonb_build_array(
 jsonb_build_object('target','un pain','translation','a loaf of bread'),
 jsonb_build_object('target','une pomme','translation','an apple'),
 jsonb_build_object('target','du fromage','translation','some cheese'),
 jsonb_build_object('target','de l’eau','translation','some water'))),
 jsonb_build_object('heading','Ask for quantities','body','Use un kilo de… for a kilogram of and une bouteille de… for a bottle of. The word de may contract or change in some contexts; learn common shopping phrases as complete expressions.','examples',jsonb_build_array(
 jsonb_build_object('target','un kilo de pommes','translation','a kilogram of apples'),
 jsonb_build_object('target','une bouteille d’eau','translation','a bottle of water'),
 jsonb_build_object('target','Je voudrais du fromage.','translation','I would like some cheese.')))))),
('fr','grammar','present-tense-er-verbs','elementary','Present tense of regular -er verbs','Use common present-tense forms of regular French -er verbs.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Recognise an -er verb','body','Many French verbs end in -er, such as parler (to speak), aimer (to like), and habiter (to live). Remove -er and add the present-tense ending.'),
 jsonb_build_object('heading','Use the endings','body','For parler: je parle, tu parles, il/elle parle, nous parlons, vous parlez, ils/elles parlent. The je, tu, and il/elle forms often sound alike even though they are spelled differently.','examples',jsonb_build_array(
 jsonb_build_object('target','Je parle français.','translation','I speak French.'),
 jsonb_build_object('target','Nous habitons à Chennai.','translation','We live in Chennai.'),
 jsonb_build_object('target','Vous aimez le café.','translation','You like coffee.')))))),
('fr','sentence-formation','describe-your-daily-routine','elementary','Describe your daily routine','Connect everyday actions with simple time expressions.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Put an action in a sentence','body','Use a subject followed by a present-tense verb and the rest of the sentence. Common routine verbs include se lever (get up), étudier (study), travailler (work), and manger (eat).'),
 jsonb_build_object('heading','Add time expressions','body','Le matin means in the morning, l’après-midi means in the afternoon, and le soir means in the evening. Place these expressions naturally at the beginning or end of a sentence.','examples',jsonb_build_array(
 jsonb_build_object('target','Le matin, j’étudie le français.','translation','In the morning, I study French.'),
 jsonb_build_object('target','Je travaille l’après-midi.','translation','I work in the afternoon.'),
 jsonb_build_object('target','Nous mangeons le soir.','translation','We eat in the evening.')))))),
('fr','pronunciation','french-liaison-in-common-phrases','elementary','Liaison in common French phrases','Recognise liaison between words in common spoken French.',8,2,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','What is liaison?','body','In French, a normally silent final consonant may be pronounced when the next word begins with a vowel sound. This linking is called liaison. It is required in some expressions, optional in some contexts, and incorrect in others.'),
 jsonb_build_object('heading','Notice common examples','body','In les amis, the normally silent s is pronounced like a z and links to amis. In vous avez, the final s of vous links as a z sound. Do not add liaison after every final consonant; usage follows specific patterns.','examples',jsonb_build_array(
 jsonb_build_object('target','les amis','translation','the friends (linking z sound)'),
 jsonb_build_object('target','vous avez','translation','you have (linking z sound)'),
 jsonb_build_object('target','un grand arbre','translation','a large tree (linking t sound in careful speech)')))))),
('fr','reading-comprehension','read-a-weekday-schedule','elementary','Read a weekday schedule','Understand a short description of a typical weekday.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Read the passage','body','Le lundi, Camille se lève à sept heures. Elle prend le petit-déjeuner, puis elle va à l’université en bus. Elle étudie le français le matin et travaille à la bibliothèque l’après-midi. Le soir, elle rentre chez elle et lit un livre.'),
 jsonb_build_object('heading','Understand the details','body','Camille gets up at seven, travels to university by bus, studies French in the morning, and works in the library in the afternoon. In the evening, she returns home and reads a book.','examples',jsonb_build_array(
 jsonb_build_object('target','à sept heures','translation','at seven o’clock'),
 jsonb_build_object('target','en bus','translation','by bus'),
 jsonb_build_object('target','à la bibliothèque','translation','at the library')))))),
('fr','everyday-conversations','ask-for-and-give-directions','elementary','Ask for and give directions','Use polite questions and basic direction words around town.',9,2,true,
jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading','Ask where a place is','body','Use Où se trouve… ? to ask where something is. Excusez-moi is a polite way to get someone’s attention.'),
 jsonb_build_object('heading','Understand simple directions','body','À gauche means to the left, à droite means to the right, tout droit means straight ahead, and près de means near.','examples',jsonb_build_array(
 jsonb_build_object('target','Excusez-moi, où se trouve la gare ?','translation','Excuse me, where is the station?'),
 jsonb_build_object('target','Allez tout droit.','translation','Go straight ahead.'),
 jsonb_build_object('target','Tournez à gauche.','translation','Turn left.'))))));

create temporary table _fr_elementary_seed(slug,position,prompt,options,hint,expected_answer,explanation) on commit drop as
select * from (values
('food-and-market-shopping',1,'Which expression means “a bottle of water”?','["un kilo de pommes","une bouteille d’eau","du fromage","un pain"]'::jsonb,'Look for bouteille, which means bottle.','"une bouteille d’eau"'::jsonb,'Une bouteille d’eau means a bottle of water.'),
('food-and-market-shopping',2,'What does une pomme mean?','["an apple","a loaf of bread","some cheese","a bottle"]'::jsonb,'It is a fruit.','"an apple"'::jsonb,'Une pomme means an apple.'),
('food-and-market-shopping',3,'Complete the request: Je voudrais ___ fromage.','["du","de la","des","un"]'::jsonb,'Fromage is masculine; this is a partitive article.','"du"'::jsonb,'Du fromage means some cheese.'),
('present-tense-er-verbs',1,'Choose the correct form: Nous ___ français.','["parle","parlez","parlons","parlent"]'::jsonb,'The subject nous takes the -ons ending.','"parlons"'::jsonb,'Nous parlons is the nous form of parler.'),
('present-tense-er-verbs',2,'Which sentence means “You (formal/plural) like coffee”?','["Tu aimes le café.","Vous aimez le café.","Nous aimons le café.","Ils aiment le café."]'::jsonb,'Look for the vous subject.','"Vous aimez le café."'::jsonb,'Vous aimez le café means you like coffee.'),
('present-tense-er-verbs',3,'What is the infinitive form of parle?','["parler","parlé","parlons","parlait"]'::jsonb,'Remove the conjugated ending and restore the infinitive ending.','"parler"'::jsonb,'Parler is the infinitive meaning to speak.'),
('describe-your-daily-routine',1,'Which phrase means “in the morning”?','["le soir","l’après-midi","le matin","la nuit"]'::jsonb,'It includes matin, meaning morning.','"le matin"'::jsonb,'Le matin means in the morning.'),
('describe-your-daily-routine',2,'Choose the correct translation of Je travaille l’après-midi.','["I work in the afternoon.","I study in the morning.","I eat in the evening.","I get up at seven."]'::jsonb,'Travaille comes from travailler, to work.','"I work in the afternoon."'::jsonb,'Je travaille l’après-midi means I work in the afternoon.'),
('describe-your-daily-routine',3,'Which verb means “to study”?','["manger","étudier","dormir","rentrer"]'::jsonb,'It begins with é and appears in the lesson examples.','"étudier"'::jsonb,'Étudier means to study.'),
('french-liaison-in-common-phrases',1,'In les amis, how is the final s commonly linked?','["As a z sound","As an s sound","It is always silent","As a sh sound"]'::jsonb,'The liaison changes the sound of the normally silent s.','"As a z sound"'::jsonb,'In les amis, liaison makes the s sound like z.'),
('french-liaison-in-common-phrases',2,'Which phrase contains a common liaison?','["vous avez","avec du pain","un café","bonjour"]'::jsonb,'The final consonant of the first word links to the vowel sound that follows.','"vous avez"'::jsonb,'In vous avez, the final s links as a z sound.'),
('french-liaison-in-common-phrases',3,'Should you pronounce every silent final consonant before every next word?','["Yes, always","No, liaison follows specific patterns","Only in questions","Only in written French"]'::jsonb,'The lesson says liaison is required in some places and incorrect in others.','"No, liaison follows specific patterns"'::jsonb,'French liaison is rule-governed, not added everywhere.'),
('read-a-weekday-schedule',1,'At what time does Camille get up?','["Six o’clock","Seven o’clock","Eight o’clock","Nine o’clock"]'::jsonb,'Find the time after se lève à.','"Seven o’clock"'::jsonb,'The passage says Camille se lève à sept heures.'),
('read-a-weekday-schedule',2,'How does Camille travel to university?','["By train","By car","By bus","On foot"]'::jsonb,'Look for the phrase en bus.','"By bus"'::jsonb,'The passage says elle va à l’université en bus.'),
('read-a-weekday-schedule',3,'Where does Camille work in the afternoon?','["At home","At the library","At a café","At the station"]'::jsonb,'Find the place after travaille à.','"At the library"'::jsonb,'The passage says elle travaille à la bibliothèque.'),
('ask-for-and-give-directions',1,'What does à droite mean?','["To the left","Straight ahead","To the right","Nearby"]'::jsonb,'It is the opposite direction of à gauche.','"To the right"'::jsonb,'À droite means to the right.'),
('ask-for-and-give-directions',2,'Which question asks “Where is the station?”','["Où se trouve la gare ?","Quel âge as-tu ?","Combien ça coûte ?","Comment tu t’appelles ?"]'::jsonb,'Look for gare, meaning station.','"Où se trouve la gare ?"'::jsonb,'Où se trouve la gare ? asks where the station is.'),
('ask-for-and-give-directions',3,'What does Allez tout droit mean?','["Turn left","Go straight ahead","Turn right","Stop here"]'::jsonb,'Tout droit means straight ahead.','"Go straight ahead"'::jsonb,'Allez tout droit means go straight ahead.')
) as rows(slug,position,prompt,options,hint,expected_answer,explanation);

insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,'multiple_choice',s.prompt,s.options,s.hint,s.position
from _fr_elementary_seed s join public.lessons l
on l.language_code='fr' and l.slug=s.slug;

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation
from _fr_elementary_seed s
join public.lessons l on l.language_code='fr' and l.slug=s.slug
join public.lesson_exercises e on e.lesson_id=l.id and e.position=s.position;
commit;