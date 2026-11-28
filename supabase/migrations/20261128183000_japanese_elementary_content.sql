-- LinguaNest Phase 10: Japanese elementary (A2-oriented) lesson pack.
begin;
insert into public.lessons
(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
values
('ja','vocabulary','travel-and-transport','elementary','Travel and transport','Use practical Japanese words for stations, trains, and tickets.',9,2,true,
'{"sections":[{"heading":"Transport vocabulary","body":"Learn common words with their readings: 電車（でんしゃ, train）, 駅（えき, station）, バス (bus), and 切符（きっぷ, ticket).","examples":[{"target":"電車（でんしゃ）","translation":"train"},{"target":"駅（えき）","translation":"station"},{"target":"切符（きっぷ）","translation":"ticket"}]},{"heading":"Useful travel phrases","body":"Use 駅はどこですか to ask where the station is and 東京までいくらですか to ask the fare to Tokyo.","examples":[{"target":"駅はどこですか。","translation":"Where is the station?"},{"target":"東京までいくらですか。","translation":"How much is it to Tokyo?"}]}]}'::jsonb),
('ja','grammar','te-form-and-requests','elementary','The て-form for requests','Use common て-form patterns to make polite requests.',9,2,true,
'{"sections":[{"heading":"Recognise the て-form","body":"The て-form connects actions and appears in requests. Common examples include 食べて (eat, then… / eat, please in a request pattern) and 見て (look)."},{"heading":"Make a polite request","body":"Add ください to the て-form to make a polite request. For example, 見てください means please look. Verb changes depend on the verb group, so learn frequent forms as examples.","examples":[{"target":"ゆっくり話してください。","translation":"Please speak slowly."},{"target":"ここに書いてください。","translation":"Please write here."},{"target":"もう一度言ってください。","translation":"Please say it one more time."}]}]}'::jsonb),
('ja','sentence-formation','make-plans-and-invitations','elementary','Make plans and invitations','Invite someone and arrange a simple time and place.',9,2,true,
'{"sections":[{"heading":"Invite someone","body":"Use いっしょに…ませんか to make a polite invitation, literally asking whether someone would do something together."},{"heading":"Set the time and place","body":"Use 土曜日に (on Saturday), 六時に (at six), and どこで会いましょうか (Where shall we meet?).","examples":[{"target":"いっしょに映画を見ませんか。","translation":"Would you like to watch a film together?"},{"target":"土曜日の六時に会いましょう。","translation":"Let’s meet at six on Saturday."},{"target":"駅で会いましょう。","translation":"Let’s meet at the station."}]}]}'::jsonb),
('ja','pronunciation','long-vowels-and-double-consonants','elementary','Long vowels and double consonants','Hear the difference made by vowel length and small っ.',8,2,true,
'{"sections":[{"heading":"Long vowels","body":"A long vowel is held for an extra beat in Japanese. Length can distinguish words, so do not shorten it. For example, おばさん (aunt) and おばあさん (grandmother) differ in vowel length."},{"heading":"Small っ","body":"The small っ marks a brief pause before the following consonant, as in きって (postage stamp). It takes one timing beat.","examples":[{"target":"おばさん","translation":"aunt"},{"target":"おばあさん","translation":"grandmother"},{"target":"きって","translation":"postage stamp"}]}]}'::jsonb),
('ja','reading-comprehension','read-a-weekend-message','elementary','Read a weekend message','Understand a short message about a weekend plan.',9,2,true,
'{"sections":[{"heading":"Read the message","body":"土曜日に友だちと京都へ行きます。朝八時に駅で会います。電車で行って、お寺を見ます。昼ごはんにうどんを食べます。日曜日は家で日本語を勉強します。"},{"heading":"Understand the details","body":"The writer goes to Kyoto with a friend on Saturday. They meet at the station at eight in the morning, travel by train, see a temple, and eat udon for lunch. On Sunday, the writer studies Japanese at home.","examples":[{"target":"土曜日（どようび）","translation":"Saturday"},{"target":"朝八時（あさはちじ）","translation":"eight in the morning"},{"target":"友だち（ともだち）","translation":"friend"}]}]}'::jsonb),
('ja','everyday-conversations','at-a-hotel','elementary','At a hotel','Check in and ask simple questions at a hotel.',9,2,true,
'{"sections":[{"heading":"Check in","body":"Use 予約しています to say you have a reservation. お名前は何ですか asks what your name is."},{"heading":"Ask about hotel services","body":"朝ごはんは何時ですか asks what time breakfast is. Wi-Fiはありますか asks whether Wi-Fi is available.","examples":[{"target":"予約しています。","translation":"I have a reservation."},{"target":"朝ごはんは何時ですか。","translation":"What time is breakfast?"},{"target":"Wi-Fiはありますか。","translation":"Is Wi-Fi available?"}]}]}'::jsonb);

create temporary table _ja_elementary_seed(slug,position,prompt,options,hint,expected_answer,explanation) on commit drop as
select * from (values
('travel-and-transport',1,'What does 駅（えき） mean?','["station","train","ticket","airport"]'::jsonb,'It is where you catch a train.','"station"'::jsonb,'駅（えき） means station.'),
('travel-and-transport',2,'Which word means “ticket”?','["電車","切符","駅","バス"]'::jsonb,'It is read きっぷ.','"切符"'::jsonb,'切符（きっぷ） means ticket.'),
('travel-and-transport',3,'How do you ask “Where is the station?”','["駅はどこですか。","電車は何時ですか。","切符はいくらですか。","東京へ行きます。"]'::jsonb,'Look for どこ, meaning where.','"駅はどこですか。"'::jsonb,'駅はどこですか asks where the station is.'),
('te-form-and-requests',1,'What does 見てください mean?','["Please look.","Please listen.","Please write.","Please wait."]'::jsonb,'見て is the て-form of 見る.','"Please look."'::jsonb,'見てください is a polite request to look.'),
('te-form-and-requests',2,'Complete the request: ゆっくり___ください。','["話して","話す","話した","話します"]'::jsonb,'The て-form of 話す is 話して.','"話して"'::jsonb,'ゆっくり話してください means please speak slowly.'),
('te-form-and-requests',3,'Which ending commonly makes a polite request with the て-form?','["です","ください","でした","ません"]'::jsonb,'It follows the verb in て-form.','"ください"'::jsonb,'ください makes a polite request when added to a て-form.'),
('make-plans-and-invitations',1,'Which phrase is a polite invitation to watch a film together?','["いっしょに映画を見ませんか。","映画を見ました。","映画はどこですか。","映画がありません。"]'::jsonb,'Look for いっしょに and 見ませんか.','"いっしょに映画を見ませんか。"'::jsonb,'This asks whether the listener would like to watch a film together.'),
('make-plans-and-invitations',2,'What does 土曜日 mean?','["Monday","Friday","Saturday","Sunday"]'::jsonb,'It is the day beginning with 土.','"Saturday"'::jsonb,'土曜日（どようび） means Saturday.'),
('make-plans-and-invitations',3,'What does 駅で会いましょう mean?','["Let’s meet at the station.","Let’s go by train.","Let’s meet tomorrow.","Let’s study at home."]'::jsonb,'駅 is station and 会いましょう is let’s meet.','"Let’s meet at the station."'::jsonb,'駅で会いましょう means let’s meet at the station.'),
('long-vowels-and-double-consonants',1,'Which word means “grandmother”?','["おばさん","おばあさん","おとうさん","おねえさん"]'::jsonb,'It has a long あ sound after ば.','"おばあさん"'::jsonb,'おばあさん means grandmother.'),
('long-vowels-and-double-consonants',2,'What does the small っ indicate?','["A brief pause before the next consonant","A question","A long vowel","A silent sentence ending"]'::jsonb,'It takes one timing beat.','"A brief pause before the next consonant"'::jsonb,'Small っ marks a short consonant hold or pause.'),
('long-vowels-and-double-consonants',3,'What does きって mean?','["postage stamp","train station","grandmother","weekend"]'::jsonb,'Notice the small っ in the middle.','"postage stamp"'::jsonb,'きって means postage stamp.'),
('read-a-weekend-message',1,'Where does the writer go on Saturday?','["大阪","京都","東京","奈良"]'::jsonb,'Find the place after へ行きます.','"京都"'::jsonb,'The passage says the writer goes to Kyoto.'),
('read-a-weekend-message',2,'What time do they meet at the station?','["Seven in the morning","Eight in the morning","Nine in the morning","Eight in the evening"]'::jsonb,'Find 朝八時.','"Eight in the morning"'::jsonb,'朝八時 means eight in the morning.'),
('read-a-weekend-message',3,'What does the writer do on Sunday?','["Visits a temple","Studies Japanese at home","Travels to Kyoto","Eats udon with a friend"]'::jsonb,'Find the sentence beginning 日曜日は.','"Studies Japanese at home"'::jsonb,'The passage says 日本語を勉強します at home on Sunday.'),
('at-a-hotel',1,'Which phrase means “I have a reservation”?','["予約しています。","朝ごはんです。","駅はどこですか。","お名前は何ですか。"]'::jsonb,'予約 means reservation.','"予約しています。"'::jsonb,'予約しています means I have a reservation.'),
('at-a-hotel',2,'How do you ask “What time is breakfast?”','["朝ごはんは何時ですか。","Wi-Fiはありますか。","お名前は何ですか。","どこへ行きますか。"]'::jsonb,'朝ごはん means breakfast and 何時 asks what time.','"朝ごはんは何時ですか。"'::jsonb,'This question asks the breakfast time.'),
('at-a-hotel',3,'What does Wi-Fiはありますか ask?','["Is Wi-Fi available?","Where is the station?","What time is checkout?","Do you have a ticket?"]'::jsonb,'ありますか asks whether something exists or is available.','"Is Wi-Fi available?"'::jsonb,'Wi-Fiはありますか asks whether Wi-Fi is available.')
) as rows(slug,position,prompt,options,hint,expected_answer,explanation);

insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,'multiple_choice',s.prompt,s.options,s.hint,s.position
from _ja_elementary_seed s join public.lessons l on l.language_code='ja' and l.slug=s.slug;
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,s.expected_answer,s.explanation from _ja_elementary_seed s
join public.lessons l on l.language_code='ja' and l.slug=s.slug
join public.lesson_exercises e on e.lesson_id=l.id and e.position=s.position;
commit;