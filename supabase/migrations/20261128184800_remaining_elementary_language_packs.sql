-- LinguaNest Phase 10: remaining elementary packs (Korean, Tamil, Hindi, Chinese, Arabic).
begin;

create temporary table _elementary_lessons(
 language_code text, category_code text, slug text, title text, summary text,
 body text, examples jsonb
) on commit drop;

insert into _elementary_lessons values
-- Korean
('ko','vocabulary','travel-and-transport','Travel and transport','Learn useful transport words and travel phrases.',
'교통수단 means means of transport. 기차 is train, 버스 is bus, 지하철 is subway, and 표 is ticket. Learn the words in short travel phrases.',
'[{"target":"기차","translation":"train"},{"target":"버스","translation":"bus"},{"target":"지하철","translation":"subway"},{"target":"표 한 장 주세요.","translation":"One ticket, please."}]'::jsonb),
('ko','grammar','past-tense-어요','Past tense with -았어요 and -었어요','Talk about completed actions in polite informal Korean.',
'For many verbs, remove 다 and add 았어요 or 었어요 according to the final vowel of the verb stem. 했어요 is the common past form of 하다. These are polite informal endings.',
'[{"target":"가다 → 갔어요","translation":"to go → went"},{"target":"먹다 → 먹었어요","translation":"to eat → ate"},{"target":"공부하다 → 공부했어요","translation":"to study → studied"}]'::jsonb),
('ko','sentence-formation','make-weekend-plans','Make weekend plans','Invite someone and suggest a time in Korean.',
'Use 주말에 to mean on the weekend. 같이 means together. Polite suggestions often use -(으)ㄹ까요? and invitations can use 같이 갈래요? in friendly conversation.',
'[{"target":"주말에 뭐 해요?","translation":"What are you doing this weekend?"},{"target":"같이 영화 볼까요?","translation":"Shall we watch a movie together?"},{"target":"토요일에 만나요.","translation":"Let us meet on Saturday."}]'::jsonb),
('ko','pronunciation','korean-batchim-sounds','Final consonants (받침)','Notice how final consonants are pronounced at the end of Korean syllable blocks.',
'받침 is the final consonant position in a Korean syllable block. Several written final consonants are pronounced with one of a small set of ending sounds. In 연음, a final consonant may link to a following vowel-initial syllable.',
'[{"target":"밥","translation":"rice/meal; final ㅂ sound"},{"target":"책","translation":"book; final ㄱ sound"},{"target":"옷","translation":"clothes; final ㅅ is pronounced like ㄷ at the end"},{"target":"한국어","translation":"Korean language; notice syllable linking"}]'::jsonb),
('ko','reading-comprehension','read-a-weekend-message','Read a weekend message','Understand a short message about weekend activities.',
'민수는 토요일에 친구와 공원에 갔어요. 함께 산책하고 점심을 먹었어요. 일요일에는 집에서 책을 읽고 음악을 들었어요. 월요일에는 학교에 가요.',
'[{"target":"토요일","translation":"Saturday"},{"target":"친구와 공원에 갔어요","translation":"went to the park with a friend"},{"target":"책을 읽고 음악을 들었어요","translation":"read a book and listened to music"}]'::jsonb),
('ko','everyday-conversations','ordering-at-a-cafe','Order at a café','Order a drink and ask for the price politely.',
'카페에서 주문할 때 이거 주세요 means please give me this. 아메리카노 한 잔 주세요 means one Americano, please. 얼마예요? asks how much it costs.',
'[{"target":"아메리카노 한 잔 주세요.","translation":"One Americano, please."},{"target":"이거 얼마예요?","translation":"How much is this?"},{"target":"카드로 계산할게요.","translation":"I will pay by card."}]'::jsonb),
-- Tamil
('ta','vocabulary','travel-and-transport','பயணமும் போக்குவரத்தும்','Learn common transport words and useful travel phrases.',
'பேருந்து means bus, தொடர்வண்டி means train, நிலையம் means station, and பயணச்சீட்டு means ticket. Use these words when asking about a journey.',
'[{"target":"பேருந்து","translation":"bus"},{"target":"தொடர்வண்டி","translation":"train"},{"target":"நிலையம்","translation":"station"},{"target":"ஒரு பயணச்சீட்டு வேண்டும்.","translation":"I need one ticket."}]'::jsonb),
('ta','grammar','tamil-past-tense','Past tense in everyday Tamil','Recognise simple past-tense verb forms in everyday sentences.',
'Tamil verbs change their endings to show tense and person. In these examples, சென்றேன் means I went, சாப்பிட்டேன் means I ate, and படித்தேன் means I studied/read. Learn each verb in a complete sentence.',
'[{"target":"நான் பள்ளிக்குச் சென்றேன்.","translation":"I went to school."},{"target":"நான் உணவு சாப்பிட்டேன்.","translation":"I ate food."},{"target":"அவர் புத்தகம் படித்தார்.","translation":"He/she read a book."}]'::jsonb),
('ta','sentence-formation','make-weekend-plans','திட்டங்களையும் அழைப்புகளையும் கூறுதல்','Make a simple invitation and arrange a meeting time.',
'Use இந்த வார இறுதியில் to mean this weekend. சேர்ந்து means together. A polite invitation can be formed with வருகிறீர்களா? (will you come?) or போகலாமா? (shall we go?).',
'[{"target":"இந்த வார இறுதியில் என்ன செய்கிறீர்கள்?","translation":"What are you doing this weekend?"},{"target":"நாம் சேர்ந்து திரைப்படம் பார்க்கலாமா?","translation":"Shall we watch a film together?"},{"target":"சனிக்கிழமை சந்திப்போம்.","translation":"Let us meet on Saturday."}]'::jsonb),
('ta','pronunciation','tamil-retroflex-and-dental-sounds','ழ, ள, ல ஒலிகள்','Notice the differences between important Tamil consonant sounds.',
'Tamil distinguishes several sounds that may look or sound similar to new learners. Practise ழ, ள, and ல carefully. The sound ழ in தமிழ் is a distinctive Tamil sound; listen to a fluent speaker and repeat slowly.',
'[{"target":"தமிழ்","translation":"Tamil; includes ழ"},{"target":"பள்ளி","translation":"school; includes ள"},{"target":"இலை","translation":"leaf; includes ல"}]'::jsonb),
('ta','reading-comprehension','read-a-weekend-message','வார இறுதி செய்தியைப் படித்தல்','Understand a short passage about weekend activities.',
'மீனா சனிக்கிழமை காலை சந்தைக்குச் சென்றாள். அவள் காய்கறிகளும் பழங்களும் வாங்கினாள். மாலையில் நண்பியுடன் பூங்காவிற்குச் சென்றாள். ஞாயிற்றுக்கிழமை வீட்டில் ஓய்வெடுத்து புத்தகம் படித்தாள்.',
'[{"target":"சந்தை","translation":"market"},{"target":"காய்கறிகளும் பழங்களும்","translation":"vegetables and fruits"},{"target":"புத்தகம் படித்தாள்","translation":"she read a book"}]'::jsonb),
('ta','everyday-conversations','ordering-at-a-cafe','உணவகத்தில் ஆர்டர் செய்தல்','Order a drink or snack and ask the price politely.',
'ஒரு தேநீர் வேண்டும் means I would like a tea. இதன் விலை என்ன? asks what the price is. தயவுசெய்து is a polite please.',
'[{"target":"ஒரு தேநீர் வேண்டும்.","translation":"I would like a tea."},{"target":"இதன் விலை என்ன?","translation":"What is its price?"},{"target":"தயவுசெய்து தண்ணீர் கொடுங்கள்.","translation":"Please give me water."}]'::jsonb),
-- Hindi
('hi','vocabulary','travel-and-transport','यात्रा और परिवहन','Learn common transport words and useful travel phrases.',
'बस means bus, ट्रेन means train, स्टेशन means station, and टिकट means ticket. Learn each word in a short phrase you can use while travelling.',
'[{"target":"बस","translation":"bus"},{"target":"ट्रेन","translation":"train"},{"target":"स्टेशन","translation":"station"},{"target":"एक टिकट दीजिए।","translation":"One ticket, please."}]'::jsonb),
('hi','grammar','simple-past-tense','Simple past tense','Recognise common completed-action forms in Hindi.',
'Hindi often uses ने with the subject in many perfective transitive sentences. For this elementary lesson, learn common complete expressions: मैं गया/गई (I went), मैंने खाना खाया (I ate food), and मैंने पढ़ाई की (I studied). Gender agreement matters.',
'[{"target":"मैं बाज़ार गया। / गई।","translation":"I went to the market (masculine/feminine speaker)."},{"target":"मैंने खाना खाया।","translation":"I ate food."},{"target":"मैंने हिंदी पढ़ी।","translation":"I studied Hindi."}]'::jsonb),
('hi','sentence-formation','make-weekend-plans','योजनाएँ और निमंत्रण','Invite someone and arrange a time to meet.',
'इस सप्ताहांत means this weekend. साथ में means together. क्या हम ... चलें? is a useful way to suggest doing something together.',
'[{"target":"इस सप्ताहांत आप क्या करेंगे?","translation":"What will you do this weekend?"},{"target":"क्या हम साथ में फ़िल्म देखें?","translation":"Shall we watch a film together?"},{"target":"शनिवार को मिलते हैं।","translation":"Let us meet on Saturday."}]'::jsonb),
('hi','pronunciation','aspirated-and-retroflex-sounds','Aspirated and retroflex sounds','Hear the difference between important Hindi consonant pairs.',
'Hindi distinguishes aspirated and unaspirated consonants, such as क / ख, and dental and retroflex consonants, such as त / ट. The tongue position and the release of air change the sound.',
'[{"target":"कल / खल (क / ख)","translation":"Compare unaspirated क and aspirated ख."},{"target":"ताला / टाला (त / ट)","translation":"Compare dental त and retroflex ट."},{"target":"फल","translation":"fruit; aspirated फ"}]'::jsonb),
('hi','reading-comprehension','read-a-weekend-message','सप्ताहांत का संदेश पढ़ें','Understand a short message about weekend activities.',
'रवि शनिवार को अपने दोस्त के साथ पार्क गया। दोनों ने वहाँ टहलने के बाद दोपहर का खाना खाया। रविवार को रवि घर पर रहा, किताब पढ़ी और संगीत सुना।',
'[{"target":"शनिवार","translation":"Saturday"},{"target":"दोस्त के साथ पार्क गया","translation":"went to the park with a friend"},{"target":"किताब पढ़ी और संगीत सुना","translation":"read a book and listened to music"}]'::jsonb),
('hi','everyday-conversations','ordering-at-a-cafe','कैफ़े में ऑर्डर देना','Order a drink and ask its price politely.',
'एक चाय दीजिए means one tea, please. इसकी कीमत कितनी है? asks how much it costs. कृपया is a polite please.',
'[{"target":"एक चाय दीजिए।","translation":"One tea, please."},{"target":"इसकी कीमत कितनी है?","translation":"How much does this cost?"},{"target":"कृपया पानी दीजिए।","translation":"Please give me water."}]'::jsonb),
-- Chinese (Simplified)
('zh','vocabulary','travel-and-transport','旅行与交通','Learn common transport words and useful travel phrases.',
'火车 (huǒchē) means train, 公共汽车 (gōnggòng qìchē) means bus, 地铁 (dìtiě) means subway, and 车票 (chēpiào) means ticket. Pinyin is included to support pronunciation.',
'[{"target":"火车 (huǒchē)","translation":"train"},{"target":"公共汽车 (gōnggòng qìchē)","translation":"bus"},{"target":"地铁 (dìtiě)","translation":"subway"},{"target":"请给我一张票。 (Qǐng gěi wǒ yì zhāng piào.)","translation":"One ticket, please."}]'::jsonb),
('zh','grammar','past-time-with-le','Use 了 to mark completed actions','Use 了 in common sentences to describe a completed action.',
'了 (le) often marks a change or a completed action, depending on context. It commonly follows the verb in sentences such as 我吃了饭 (I ate a meal) and 他去了学校 (He went to school). It is not a direct equivalent of English past tense in every sentence.',
'[{"target":"我吃了饭。 (Wǒ chī le fàn.)","translation":"I ate a meal."},{"target":"她买了书。 (Tā mǎi le shū.)","translation":"She bought a book."},{"target":"我们去了公园。 (Wǒmen qù le gōngyuán.)","translation":"We went to the park."}]'::jsonb),
('zh','sentence-formation','make-weekend-plans','安排周末计划','Invite someone and arrange a time to meet.',
'周末 (zhōumò) means weekend. 一起 (yìqǐ) means together. Use 我们一起……吧 to make a friendly suggestion.',
'[{"target":"周末你做什么？ (Zhōumò nǐ zuò shénme?)","translation":"What are you doing this weekend?"},{"target":"我们一起看电影吧。 (Wǒmen yìqǐ kàn diànyǐng ba.)","translation":"Let us watch a film together."},{"target":"星期六见。 (Xīngqīliù jiàn.)","translation":"See you on Saturday."}]'::jsonb),
('zh','pronunciation','four-tones-and-tone-changes','The four tones and tone changes','Practise recognising Mandarin tones and a common tone change.',
'Mandarin uses four main tones and a neutral tone. The syllable mā, má, mǎ, and mà changes meaning with tone. When two third-tone syllables occur together, the first is usually pronounced with a rising tone in natural speech.',
'[{"target":"妈 mā","translation":"mother; first tone"},{"target":"麻 má","translation":"hemp; second tone"},{"target":"马 mǎ","translation":"horse; third tone"},{"target":"骂 mà","translation":"to scold; fourth tone"}]'::jsonb),
('zh','reading-comprehension','read-a-weekend-message','阅读周末消息','Understand a short message about weekend activities.',
'小明星期六和朋友去了公园。他们散步以后一起吃了午饭。星期天，小明在家看书，也听了音乐。',
'[{"target":"星期六","translation":"Saturday"},{"target":"和朋友去了公园","translation":"went to the park with a friend"},{"target":"在家看书","translation":"read a book at home"}]'::jsonb),
('zh','everyday-conversations','ordering-at-a-cafe','在咖啡馆点餐','Order a drink and ask for the price politely.',
'请给我一杯茶 (Qǐng gěi wǒ yì bēi chá) means a cup of tea, please. 这个多少钱? (Zhège duōshao qián?) asks how much this costs. 请 is a polite please.',
'[{"target":"请给我一杯茶。 (Qǐng gěi wǒ yì bēi chá.)","translation":"A cup of tea, please."},{"target":"这个多少钱？ (Zhège duōshao qián?)","translation":"How much is this?"},{"target":"请给我水。 (Qǐng gěi wǒ shuǐ.)","translation":"Please give me water."}]'::jsonb),
-- Arabic (Modern Standard Arabic)
('ar','vocabulary','travel-and-transport','السفر ووسائل النقل','Learn common transport words and useful travel phrases.',
'قِطار means train, حافلة means bus, مَحَطَّة means station, and تَذْكِرَة means ticket. Short vowel marks are included in selected words to support reading.',
'[{"target":"قِطار","translation":"train"},{"target":"حافلة","translation":"bus"},{"target":"مَحَطَّة","translation":"station"},{"target":"تَذْكِرَة واحِدَة، مِن فَضْلِكَ.","translation":"One ticket, please."}]'::jsonb),
('ar','grammar','past-tense-regular-verbs','The past tense of common verbs','Recognise simple past-tense forms in Modern Standard Arabic.',
'Arabic past-tense verbs change their endings according to the subject. ذَهَبْتُ means I went, أَكَلْتُ means I ate, and دَرَسْتُ means I studied. Learn the verb with its subject ending.',
'[{"target":"ذَهَبْتُ إِلَى المَدْرَسَةِ.","translation":"I went to school."},{"target":"أَكَلْتُ الطَّعَامَ.","translation":"I ate the food."},{"target":"دَرَسْتُ العَرَبِيَّةَ.","translation":"I studied Arabic."}]'::jsonb),
('ar','sentence-formation','make-weekend-plans','الخطط والدعوات','Invite someone and arrange a time to meet.',
'في عطلة نهاية الأسبوع means at the weekend. معًا means together. هل نذهب إلى ...؟ is a useful question meaning shall we go to ...?',
'[{"target":"ماذا ستفعل في عطلة نهاية الأسبوع؟","translation":"What will you do at the weekend?"},{"target":"هل نذهب إلى السينما معًا؟","translation":"Shall we go to the cinema together?"},{"target":"نلتقي يوم السبت.","translation":"Let us meet on Saturday."}]'::jsonb),
('ar','pronunciation','long-and-short-vowels','Long and short vowels','Recognise the difference between short vowels and long vowels in Arabic.',
'Arabic has three short vowel marks (fatḥa, kasra, ḍamma) and three corresponding long vowel letters (ا، ي، و). Vowel length can distinguish words. Short vowel marks are often omitted in everyday writing, so practise with fully marked examples first.',
'[{"target":"بَ / با","translation":"short a / long ā"},{"target":"بِ / بي","translation":"short i / long ī"},{"target":"بُ / بو","translation":"short u / long ū"}]'::jsonb),
('ar','reading-comprehension','read-a-weekend-message','قراءة رسالة عن عطلة نهاية الأسبوع','Understand a short passage about weekend activities.',
'ذهب سامر يوم السبت إلى الحديقة مع صديقه. تمشّيا قليلًا ثم تناولا الغداء. يوم الأحد بقي سامر في البيت وقرأ كتابًا واستمع إلى الموسيقى.',
'[{"target":"يوم السبت","translation":"Saturday"},{"target":"إلى الحديقة مع صديقه","translation":"to the park with his friend"},{"target":"قرأ كتابًا","translation":"read a book"}]'::jsonb),
('ar','everyday-conversations','ordering-at-a-cafe','الطلب في المقهى','Order a drink and ask for the price politely.',
'كوب من الشاي، من فضلك means a cup of tea, please. كم سعر هذا؟ asks how much this costs. من فضلك is a polite expression meaning please.',
'[{"target":"كوب من الشاي، من فضلك.","translation":"A cup of tea, please."},{"target":"كم سعر هذا؟","translation":"How much does this cost?"},{"target":"ماء، من فضلك.","translation":"Water, please."}]'::jsonb);

insert into public.lessons
(language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,is_published,content)
select language_code,category_code,slug,'elementary',title,summary,9,2,true,
 jsonb_build_object('sections',jsonb_build_array(
  jsonb_build_object('heading',title,'body',body,'examples',examples),
  jsonb_build_object('heading','Practice in context','body',summary || ' Read the examples aloud, notice the sentence pattern, and connect each expression with its English meaning.','examples',examples)
 ))
from _elementary_lessons;

create temporary table _elementary_questions(
 language_code text, slug text, position int, prompt text, options jsonb,
 hint text, expected_answer text, explanation text
) on commit drop;

insert into _elementary_questions values
-- Korean: vocabulary
('ko','travel-and-transport',1,'What does 기차 mean?','["bus","train","subway","station"]'::jsonb,'It is a form of rail transport.','train','기차 means train.'),
('ko','travel-and-transport',2,'How do you politely ask for one ticket?','["표 한 장 주세요.","안녕하세요.","어디에 있어요?","물 주세요."]'::jsonb,'표 means ticket.','표 한 장 주세요.','표 한 장 주세요 means one ticket, please.'),
('ko','travel-and-transport',3,'What does 지하철 mean?','["taxi","airplane","subway","bicycle"]'::jsonb,'It is an underground city train.','subway','지하철 means subway.'),
-- Korean grammar
('ko','past-tense-어요',1,'What is the past form of 가다 in the lesson?','["가요","갔어요","가세요","갈 거예요"]'::jsonb,'It means went.','갔어요','갔어요 is the polite informal past form of 가다.'),
('ko','past-tense-어요',2,'What does 먹었어요 mean?','["I will eat","I am eating","ate","please eat"]'::jsonb,'It is the past form of 먹다.','ate','먹었어요 means ate.'),
('ko','past-tense-어요',3,'Which is the past form of 공부하다?','["공부해요","공부했어요","공부할까요","공부하세요"]'::jsonb,'하다 becomes 했어요 in this past form.','공부했어요','공부했어요 means studied.'),
-- Korean sentence
('ko','make-weekend-plans',1,'What does 주말에 mean?','["on Monday","this morning","on the weekend","next year"]'::jsonb,'주말 means weekend.','on the weekend','주말에 means on the weekend.'),
('ko','make-weekend-plans',2,'Which phrase means “Shall we watch a movie together?”','["같이 영화 볼까요?","영화가 어디예요?","저는 학생이에요.","오늘 비가 와요."]'::jsonb,'Look for 같이 and 영화.','같이 영화 볼까요?','같이 영화 볼까요? is a suggestion to watch a movie together.'),
('ko','make-weekend-plans',3,'What does 토요일에 만나요 mean?','["Meet on Saturday.","I work on Sunday.","See you tomorrow morning.","The film is long."]'::jsonb,'토요일 is Saturday.','Meet on Saturday.','토요일에 만나요 means let us meet on Saturday.'),
-- Korean pronunciation
('ko','korean-batchim-sounds',1,'What is 받침?','["A greeting","The final consonant position in a syllable block","A verb ending","A question mark"]'::jsonb,'It appears at the bottom of a Hangul syllable block.','The final consonant position in a syllable block','받침 is the final consonant position.'),
('ko','korean-batchim-sounds',2,'How is final ㅅ commonly pronounced at the end of 옷?','["Like s","Like d/t","Like m","It is a vowel"]'::jsonb,'Final consonants neutralise to a limited set of sounds.','Like d/t','Final ㅅ is pronounced like ㄷ at the end of a syllable.'),
('ko','korean-batchim-sounds',3,'What can happen when a final consonant is followed by a vowel-initial syllable?','["It always disappears","It may link to the next syllable","It becomes a tone mark","The word reverses"]'::jsonb,'The lesson names this linking process 연음.','It may link to the next syllable','연음 describes consonant linking across syllables.'),
-- Korean reading
('ko','read-a-weekend-message',1,'Where did Minsu go on Saturday?','["To a library","To a park","To a hospital","To a station"]'::jsonb,'Find 공원에 갔어요.','To a park','The passage says Minsu went to a park.'),
('ko','read-a-weekend-message',2,'Who went with Minsu?','["His teacher","His friend","His brother","His parents"]'::jsonb,'Look for 친구와.','His friend','친구와 means with a friend.'),
('ko','read-a-weekend-message',3,'What did Minsu do at home on Sunday?','["Cooked and cleaned","Read and listened to music","Studied at school","Played football"]'::jsonb,'The final sentence mentions a book and music.','Read and listened to music','He read a book and listened to music.'),
-- Korean conversation
('ko','ordering-at-a-cafe',1,'How do you order one Americano politely?','["아메리카노 한 잔 주세요.","어디에 가요?","저는 괜찮아요.","내일 만나요."]'::jsonb,'한 잔 means one cup/glass.','아메리카노 한 잔 주세요.','This means one Americano, please.'),
('ko','ordering-at-a-cafe',2,'What does 얼마예요? mean?','["Where is it?","How much is it?","What time is it?","Who is that?"]'::jsonb,'It is used when asking about price.','How much is it?','얼마예요? asks how much something costs.'),
('ko','ordering-at-a-cafe',3,'What does 카드로 계산할게요 mean?','["I will pay by card.","I would like water.","The café is closed.","One coffee, please."]'::jsonb,'카드 means card and 계산 means payment/calculation.','I will pay by card.','카드로 계산할게요 means I will pay by card.'),
-- Tamil vocabulary
('ta','travel-and-transport',1,'What does பேருந்து mean?','["train","bus","station","ticket"]'::jsonb,'It is a common road transport vehicle.','bus','பேருந்து means bus.'),
('ta','travel-and-transport',2,'Which word means station?','["நிலையம்","பழம்","பள்ளி","நேரம்"]'::jsonb,'It is where trains or buses stop.','நிலையம்','நிலையம் means station.'),
('ta','travel-and-transport',3,'How do you say “I need one ticket”?','["ஒரு பயணச்சீட்டு வேண்டும்.","நன்றி.","நான் வீட்டில் இருக்கிறேன்.","வணக்கம்."]'::jsonb,'பயணச்சீட்டு means ticket.','ஒரு பயணச்சீட்டு வேண்டும்.','This sentence means I need one ticket.'),
-- Tamil grammar
('ta','tamil-past-tense',1,'What does சென்றேன் mean?','["I will go","I went","I am going","Please go"]'::jsonb,'It is a past-tense form.','I went','சென்றேன் means I went.'),
('ta','tamil-past-tense',2,'Which sentence means “I ate food”?','["நான் உணவு சாப்பிட்டேன்.","நான் பள்ளிக்குச் செல்கிறேன்.","அவர் பாடுகிறார்.","நாளை வருவேன்."]'::jsonb,'Look for சாப்பிட்டேன்.','நான் உணவு சாப்பிட்டேன்.','நான் உணவு சாப்பிட்டேன் means I ate food.'),
('ta','tamil-past-tense',3,'Which word means “studied/read” in the lesson?','["சென்றேன்","படித்தேன்","கொடுக்கிறேன்","வருவேன்"]'::jsonb,'It comes from படி.','படித்தேன்','படித்தேன் is a past form meaning studied or read.'),
-- Tamil sentence
('ta','make-weekend-plans',1,'What does இந்த வார இறுதியில் mean?','["next month","this weekend","every morning","last year"]'::jsonb,'வார இறுதி means weekend.','this weekend','இந்த வார இறுதியில் means this weekend.'),
('ta','make-weekend-plans',2,'Which phrase means “Shall we watch a film together?”','["நாம் சேர்ந்து திரைப்படம் பார்க்கலாமா?","நான் வீட்டிற்குச் செல்கிறேன்.","இது என்ன விலை?","அவர் மருத்துவர்."]'::jsonb,'Look for சேர்ந்து and திரைப்படம்.','நாம் சேர்ந்து திரைப்படம் பார்க்கலாமா?','This is a polite suggestion to watch a film together.'),
('ta','make-weekend-plans',3,'What does சனிக்கிழமை சந்திப்போம் mean?','["We met yesterday.","Let us meet on Saturday.","I work on Friday.","See you next year."]'::jsonb,'சனிக்கிழமை is Saturday.','Let us meet on Saturday.','சனிக்கிழமை சந்திப்போம் means let us meet on Saturday.'),
-- Tamil pronunciation
('ta','tamil-retroflex-and-dental-sounds',1,'Which letter is the distinctive Tamil ழ sound?','["ல","ள","ழ","ற"]'::jsonb,'It appears in the word தமிழ்.','ழ','ழ is a distinctive Tamil consonant sound.'),
('ta','tamil-retroflex-and-dental-sounds',2,'Which word in the lesson contains ள?','["பள்ளி","இலை","மரம்","நீர்"]'::jsonb,'It means school.','பள்ளி','பள்ளி contains ள.'),
('ta','tamil-retroflex-and-dental-sounds',3,'What is a useful way to practise these sound differences?','["Ignore the letters","Listen to a fluent speaker and repeat slowly","Pronounce every letter identically","Only memorise English spelling"]'::jsonb,'The lesson recommends careful listening and repetition.','Listen to a fluent speaker and repeat slowly','Listening and slow repetition help distinguish the sounds.'),
-- Tamil reading
('ta','read-a-weekend-message',1,'Where did Meena go on Saturday morning?','["To the market","To the beach","To school","To the station"]'::jsonb,'Find சந்தைக்குச் சென்றாள்.','To the market','The passage says Meena went to the market.'),
('ta','read-a-weekend-message',2,'What did she buy?','["Books and pens","Vegetables and fruits","Clothes and shoes","Tea and coffee"]'::jsonb,'Look for காய்கறிகளும் பழங்களும்.','Vegetables and fruits','She bought vegetables and fruits.'),
('ta','read-a-weekend-message',3,'What did she do on Sunday?','["Visited a museum","Read a book at home","Travelled by train","Met her teacher"]'::jsonb,'The final sentence mentions வீட்டில் and புத்தகம்.','Read a book at home','She rested at home and read a book.'),
-- Tamil conversation
('ta','ordering-at-a-cafe',1,'How do you say “I would like a tea”?','["ஒரு தேநீர் வேண்டும்.","நான் வருகிறேன்.","இது நல்லது.","எங்கே போகிறீர்கள்?"]'::jsonb,'தேநீர் means tea.','ஒரு தேநீர் வேண்டும்.','ஒரு தேநீர் வேண்டும் means I would like a tea.'),
('ta','ordering-at-a-cafe',2,'What does இதன் விலை என்ன? mean?','["What is its price?","Where is the bus?","What is your name?","Is the shop open?"]'::jsonb,'விலை means price.','What is its price?','இதன் விலை என்ன? asks what its price is.'),
('ta','ordering-at-a-cafe',3,'Which word is a polite “please”?','["தயவுசெய்து","நேற்று","புத்தகம்","வீடு"]'::jsonb,'It is used to make a request polite.','தயவுசெய்து','தயவுசெய்து means please.'),
-- Hindi vocabulary
('hi','travel-and-transport',1,'What does ट्रेन mean?','["bus","train","station","ticket"]'::jsonb,'It is a common form of rail transport.','train','ट्रेन means train.'),
('hi','travel-and-transport',2,'Which word means ticket?','["स्टेशन","टिकट","सड़क","समय"]'::jsonb,'You need it to travel.','टिकट','टिकट means ticket.'),
('hi','travel-and-transport',3,'How do you politely ask for one ticket?','["एक टिकट दीजिए।","आप कैसे हैं?","मुझे पानी चाहिए।","कल मिलते हैं।"]'::jsonb,'दीजिए is a polite request form.','एक टिकट दीजिए।','एक टिकट दीजिए means one ticket, please.'),
-- Hindi grammar
('hi','simple-past-tense',1,'What does मैं गया। mean when said by a male speaker?','["I will go.","I went.","I am going.","I go every day."]'::jsonb,'It is the masculine form shown in the lesson.','I went.','मैं गया means I went (masculine speaker); गई is feminine.'),
('hi','simple-past-tense',2,'Which phrase means “I ate food”?','["मैंने खाना खाया।","मैं घर जाता हूँ।","वह पढ़ती है।","हम कल आएँगे।"]'::jsonb,'Look for खाना खाया.','मैंने खाना खाया।','मैंने खाना खाया means I ate food.'),
('hi','simple-past-tense',3,'What does मैंने पढ़ाई की mean?','["I studied.","I am sleeping.","I will travel.","I bought a ticket."]'::jsonb,'पढ़ाई means study.','I studied.','मैंने पढ़ाई की means I studied.'),
-- Hindi sentence
('hi','make-weekend-plans',1,'What does इस सप्ताहांत mean?','["last weekend","this weekend","every evening","next winter"]'::jsonb,'सप्ताहांत means weekend.','this weekend','इस सप्ताहांत means this weekend.'),
('hi','make-weekend-plans',2,'Which phrase suggests watching a film together?','["क्या हम साथ में फ़िल्म देखें?","मैं स्टेशन जा रहा हूँ।","यह मेरी किताब है।","आप कहाँ रहते हैं?"]'::jsonb,'Look for साथ में and फ़िल्म.','क्या हम साथ में फ़िल्म देखें?','This phrase suggests watching a film together.'),
('hi','make-weekend-plans',3,'What does शनिवार को मिलते हैं mean?','["Let us meet on Saturday.","I went on Sunday.","The shop is closed.","See you next month."]'::jsonb,'शनिवार is Saturday.','Let us meet on Saturday.','शनिवार को मिलते हैं means let us meet on Saturday.'),
-- Hindi pronunciation
('hi','aspirated-and-retroflex-sounds',1,'Which pair contrasts unaspirated and aspirated consonants?','["क / ख","म / न","ल / र","अ / आ"]'::jsonb,'The second sound has a stronger breath release.','क / ख','क is unaspirated and ख is aspirated.'),
('hi','aspirated-and-retroflex-sounds',2,'Which pair contrasts dental त and retroflex ट?','["त / ट","प / ब","स / श","क / ग"]'::jsonb,'The tongue position changes.','त / ट','त is dental and ट is retroflex.'),
('hi','aspirated-and-retroflex-sounds',3,'What helps learners distinguish these sounds?','["Ignore tongue position","Listen and practise the contrast","Remove all vowel sounds","Use English spelling only"]'::jsonb,'The lesson focuses on air release and tongue position.','Listen and practise the contrast','Listening and practising helps distinguish the sounds.'),
-- Hindi reading
('hi','read-a-weekend-message',1,'Where did Ravi go on Saturday?','["To a park","To a market","To a school","To a station"]'::jsonb,'Find पार्क गया.','To a park','Ravi went to a park.'),
('hi','read-a-weekend-message',2,'Who went with Ravi?','["His friend","His teacher","His sister","His neighbour"]'::jsonb,'Look for दोस्त के साथ.','His friend','He went with his friend.'),
('hi','read-a-weekend-message',3,'What did Ravi do on Sunday?','["Played cricket outside","Read a book and listened to music","Went to the station","Visited a museum"]'::jsonb,'The final sentence mentions किताब and संगीत.','Read a book and listened to music','He read a book and listened to music.'),
-- Hindi conversation
('hi','ordering-at-a-cafe',1,'How do you order one tea politely?','["एक चाय दीजिए।","आप कहाँ जा रहे हैं?","मुझे टिकट चाहिए।","शुभ रात्रि।"]'::jsonb,'चाय means tea.','एक चाय दीजिए।','एक चाय दीजिए means one tea, please.'),
('hi','ordering-at-a-cafe',2,'What does इसकी कीमत कितनी है? mean?','["How much does this cost?","Where is the café?","What time is it?","Who is your friend?"]'::jsonb,'कीमत means price.','How much does this cost?','इसकी कीमत कितनी है? asks how much it costs.'),
('hi','ordering-at-a-cafe',3,'Which word means “please”?','["कृपया","कल","घर","पानी"]'::jsonb,'It is a polite request word.','कृपया','कृपया means please.'),
-- Chinese vocabulary
('zh','travel-and-transport',1,'What does 火车 (huǒchē) mean?','["bus","train","subway","ticket"]'::jsonb,'It is a rail transport vehicle.','train','火车 means train.'),
('zh','travel-and-transport',2,'Which word means subway?','["地铁","车票","机场","公共汽车"]'::jsonb,'It is commonly used for city underground rail.','地铁','地铁 means subway.'),
('zh','travel-and-transport',3,'What does 请给我一张票 mean?','["One ticket, please.","Where is the station?","The bus is late.","I need some water."]'::jsonb,'票 means ticket and 请 makes the request polite.','One ticket, please.','请给我一张票 means one ticket, please.'),
-- Chinese grammar
('zh','past-time-with-le',1,'What is one common use of 了 (le) in the lesson?','["Marking a completed action","Making a plural noun","Changing a question into a command","Showing possession only"]'::jsonb,'It appears after verbs in the examples.','Marking a completed action','了 can mark a completed action in these examples.'),
('zh','past-time-with-le',2,'What does 我吃了饭 mean?','["I will cook.","I ate a meal.","I am hungry.","I bought rice."]'::jsonb,'吃 means eat and 了 marks the action in context.','I ate a meal.','我吃了饭 means I ate a meal.'),
('zh','past-time-with-le',3,'Which sentence means “She bought a book”?','["她买了书。","她看电视。","她去学校。","她喜欢茶。"]'::jsonb,'买 means buy and 书 means book.','她买了书。','她买了书 means she bought a book.'),
-- Chinese sentence
('zh','make-weekend-plans',1,'What does 周末 mean?','["weekday","weekend","morning","holiday trip"]'::jsonb,'It refers to the end of the week.','weekend','周末 means weekend.'),
('zh','make-weekend-plans',2,'Which sentence suggests watching a film together?','["我们一起看电影吧。","我今天很忙。","你住在哪里？","请给我一杯水。"]'::jsonb,'一起 means together and 看电影 means watch a film.','我们一起看电影吧。','我们一起看电影吧 is a friendly suggestion.'),
('zh','make-weekend-plans',3,'What does 星期六见 mean?','["See you on Saturday.","I work on Sunday.","The train is here.","See you next month."]'::jsonb,'星期六 is Saturday.','See you on Saturday.','星期六见 means see you on Saturday.'),
-- Chinese pronunciation
('zh','four-tones-and-tone-changes',1,'Which syllable means “mother” in the lesson?','["mā","má","mǎ","mà"]'::jsonb,'It uses the first tone.','mā','mā means mother.'),
('zh','four-tones-and-tone-changes',2,'Which syllable means “horse”?','["mā","má","mǎ","mà"]'::jsonb,'It uses the third tone.','mǎ','mǎ means horse.'),
('zh','four-tones-and-tone-changes',3,'What commonly happens to the first of two consecutive third tones?','["It becomes a rising tone in natural speech","It is always silent","Both become fourth tone","The second syllable disappears"]'::jsonb,'The lesson explains a common third-tone change.','It becomes a rising tone in natural speech','The first third tone is usually pronounced rising before another third tone.'),
-- Chinese reading
('zh','read-a-weekend-message',1,'Where did Xiaoming go on Saturday?','["To the park","To the library","To the station","To the market"]'::jsonb,'Find 公园.','To the park','小明去了公园 means Xiaoming went to the park.'),
('zh','read-a-weekend-message',2,'Who went with him?','["His friend","His teacher","His brother","His parents"]'::jsonb,'Look for 和朋友.','His friend','和朋友 means with a friend.'),
('zh','read-a-weekend-message',3,'What did Xiaoming do at home on Sunday?','["Cooked dinner","Read and listened to music","Watched a football match","Studied at school"]'::jsonb,'The final sentence mentions 看书 and 听音乐.','Read and listened to music','He read and listened to music.'),
-- Chinese conversation
('zh','ordering-at-a-cafe',1,'How do you ask for a cup of tea politely?','["请给我一杯茶。","我去学校。","你叫什么名字？","今天星期几？"]'::jsonb,'一杯茶 means a cup of tea.','请给我一杯茶。','请给我一杯茶 means a cup of tea, please.'),
('zh','ordering-at-a-cafe',2,'What does 这个多少钱 mean?','["How much is this?","Where is the station?","What time is lunch?","Who is the teacher?"]'::jsonb,'多少钱 asks about price.','How much is this?','这个多少钱 asks how much this costs.'),
('zh','ordering-at-a-cafe',3,'Which word is a polite “please”?','["请","书","车","家"]'::jsonb,'It begins the polite request in the examples.','请','请 means please.'),
-- Arabic vocabulary
('ar','travel-and-transport',1,'What does قِطار mean?','["bus","train","station","ticket"]'::jsonb,'It is a rail transport vehicle.','train','قِطار means train.'),
('ar','travel-and-transport',2,'Which word means station?','["مَحَطَّة","حافلة","ماء","كتاب"]'::jsonb,'It is where a train or bus stops.','مَحَطَّة','مَحَطَّة means station.'),
('ar','travel-and-transport',3,'What does تَذْكِرَة mean?','["ticket","weekend","restaurant","street"]'::jsonb,'You need it to travel.','ticket','تَذْكِرَة means ticket.'),
-- Arabic grammar
('ar','past-tense-regular-verbs',1,'What does ذَهَبْتُ mean?','["I went","I will go","I am going","Please go"]'::jsonb,'It is the first-person past form shown.','I went','ذَهَبْتُ means I went.'),
('ar','past-tense-regular-verbs',2,'Which phrase means “I ate the food”?','["أَكَلْتُ الطَّعَامَ.","أَذْهَبُ إِلَى البَيْتِ.","أُحِبُّ القِرَاءَةَ.","أَيْنَ المَحَطَّةُ؟"]'::jsonb,'Look for أَكَلْتُ.','أَكَلْتُ الطَّعَامَ.','أَكَلْتُ الطَّعَامَ means I ate the food.'),
('ar','past-tense-regular-verbs',3,'What does دَرَسْتُ العَرَبِيَّةَ mean?','["I studied Arabic.","I speak English.","I bought a ticket.","I visited a park."]'::jsonb,'دَرَسْتُ means I studied.','I studied Arabic.','دَرَسْتُ العَرَبِيَّةَ means I studied Arabic.'),
-- Arabic sentence
('ar','make-weekend-plans',1,'What does في عطلة نهاية الأسبوع mean?','["at the weekend","in the classroom","at the station","every morning"]'::jsonb,'عطلة نهاية الأسبوع means weekend break.','at the weekend','في عطلة نهاية الأسبوع means at the weekend.'),
('ar','make-weekend-plans',2,'Which phrase asks “Shall we go to the cinema together?”','["هل نذهب إلى السينما معًا؟","أنا أقرأ كتابًا.","أين تسكن؟","الجو جميل اليوم."]'::jsonb,'Look for نذهب and السينما.','هل نذهب إلى السينما معًا؟','This phrase suggests going to the cinema together.'),
('ar','make-weekend-plans',3,'What does نلتقي يوم السبت mean?','["Let us meet on Saturday.","I travelled yesterday.","The café is open.","See you next year."]'::jsonb,'يوم السبت means on Saturday.','Let us meet on Saturday.','نلتقي يوم السبت means let us meet on Saturday.'),
-- Arabic pronunciation
('ar','long-and-short-vowels',1,'How many short vowel marks are introduced in the lesson?','["Two","Three","Four","Six"]'::jsonb,'The lesson names fatḥa, kasra, and ḍamma.','Three','Arabic has three short vowel marks in this basic system.'),
('ar','long-and-short-vowels',2,'Which letters represent the long vowels in the lesson?','["ا، ي، و","ب، ت، ث","ج، ح، خ","د، ذ، ر"]'::jsonb,'They correspond to long ā, ī, and ū.','ا، ي، و','Alif, ya, and waw represent the three long vowels.'),
('ar','long-and-short-vowels',3,'Why practise with fully marked Arabic examples first?','["Short vowel marks are often omitted in everyday writing","Arabic has no vowels","All letters are pronounced the same","It changes the direction of writing"]'::jsonb,'The lesson notes that short marks are often left out.','Short vowel marks are often omitted in everyday writing','Fully marked examples help learners recognise short vowels.'),
-- Arabic reading
('ar','read-a-weekend-message',1,'Where did Samer go on Saturday?','["To the park","To the airport","To the market","To school"]'::jsonb,'Find الحديقة.','To the park','ذهب إلى الحديقة means he went to the park.'),
('ar','read-a-weekend-message',2,'Who went with Samer?','["His friend","His teacher","His cousin","His neighbour"]'::jsonb,'Look for مع صديقه.','His friend','مع صديقه means with his friend.'),
('ar','read-a-weekend-message',3,'What did Samer do on Sunday?','["Played football","Stayed home, read, and listened to music","Went shopping","Visited a museum"]'::jsonb,'The last sentence lists his Sunday activities.','Stayed home, read, and listened to music','He stayed at home, read a book, and listened to music.'),
-- Arabic conversation
('ar','ordering-at-a-cafe',1,'How do you ask for a cup of tea politely?','["كوب من الشاي، من فضلك.","أين المحطة؟","أنا طالب.","إلى اللقاء."]'::jsonb,'شاي means tea.','كوب من الشاي، من فضلك.','This means a cup of tea, please.'),
('ar','ordering-at-a-cafe',2,'What does كم سعر هذا؟ mean?','["How much does this cost?","Where is the café?","What day is it?","Who is your friend?"]'::jsonb,'سعر means price.','How much does this cost?','كم سعر هذا؟ asks how much this costs.'),
('ar','ordering-at-a-cafe',3,'What does من فضلك mean?','["Please","Good morning","Thank you","Goodbye"]'::jsonb,'It is a polite expression used in requests.','Please','من فضلك means please.');

-- Each lesson receives three exercises; answers remain in the private schema.
insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,hint,position)
select l.id,'multiple_choice',q.prompt,q.options,q.hint,q.position
from _elementary_questions q
join public.lessons l
 on l.language_code=q.language_code and l.slug=q.slug and l.level='elementary';

insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,to_jsonb(q.expected_answer::text),q.explanation
from _elementary_questions q
join public.lessons l
 on l.language_code=q.language_code and l.slug=q.slug and l.level='elementary'
join public.lesson_exercises e
 on e.lesson_id=l.id and e.position=q.position and e.prompt=q.prompt;

commit;
