-- A2 Reading & Writing seed for all nine non-English courses.
-- Idempotent: safe to run against an environment where these lessons already exist.

insert into public.curriculum_modules
  (language_code, stage_code, module_code, title, description, learning_outcomes, content_outline, sort_order, status)
select v.language_code, 'reading-writing', 'a2-reading-writing', v.module_title,
       'Read practical texts and produce connected written messages.',
       '["Identify key details and implied meaning","Understand notices, schedules and everyday messages","Write coherent practical messages"]'::jsonb,
       '["Reading for purpose and detail","Writing practical messages"]'::jsonb, 1, 'planned'
from (values
 ('fr','Lire et écrire'),
 ('de','Lesen und Schreiben'),
 ('es','Lectura y escritura'),
 ('ja','読解と作文'),
 ('ko','읽기와 쓰기'),
 ('ta','வாசிப்பும் எழுதுதலும்'),
 ('hi','पढ़ना और लिखना'),
 ('zh','阅读与写作'),
 ('ar','القراءة والكتابة')
) as v(language_code,module_title)
on conflict (language_code,module_code) do nothing;

with lesson_seed(language_code,slug,category_code,title,summary,target_text,english_text,sort_order) as (
 values
 ('fr','a2-reading-weekend-plan','reading-comprehension','Lire un programme de week-end','Read a weekend plan and infer details.',
  'Samedi matin, Léa prend le train pour Lyon. Elle visite le musée avec son cousin, puis ils déjeunent près de la gare. Dimanche, elle reste chez elle pour lire et préparer son examen.',
  'On Saturday morning, Léa takes the train to Lyon. She visits the museum with her cousin, then they have lunch near the station. On Sunday, she stays home to read and prepare for her exam.',901),
 ('fr','a2-writing-invitation-email','sentence-formation','Écrire une invitation','Write an informal invitation with time, place and an RSVP.',
  'Salut Emma, ça te dit de venir chez moi samedi après-midi ? Nous pouvons préparer le déjeuner et regarder un film. Dis-moi avant vendredi si tu es libre. À bientôt !',
  'Hi Emma, would you like to come to my place on Saturday afternoon? We can prepare lunch and watch a film. Let me know before Friday if you are free. See you soon!',902),
 ('de','a2-reading-train-change','reading-comprehension','Eine Zugreise verstehen','Read a travel notice and identify the change.',
  'Wegen einer Baustelle fährt der Zug nach Hamburg heute von Gleis sieben statt von Gleis drei. Die Abfahrt bleibt um 10:40 Uhr. Reisende sollen fünf Minuten früher am Bahnsteig sein.',
  'Because of construction, the train to Hamburg leaves from platform seven instead of platform three today. Departure remains at 10:40. Travellers should be on the platform five minutes earlier.',901),
 ('de','a2-writing-neighbour-message','sentence-formation','Eine Nachricht an den Nachbarn schreiben','Write a polite practical message.',
  'Hallo Frau Becker, heute Abend bekomme ich Besuch. Wir werden wahrscheinlich bis 21 Uhr sprechen. Ich achte darauf, nicht zu laut zu sein. Vielen Dank für Ihr Verständnis. Viele Grüße, Amir.',
  'Hello Ms Becker, I am having a visitor this evening. We will probably talk until 9 p.m. I will make sure not to be too loud. Thank you for your understanding. Best wishes, Amir.',902),
 ('es','a2-reading-library-notice','reading-comprehension','Leer un aviso de la biblioteca','Read a public notice and identify service details.',
  'La biblioteca municipal abrirá el sábado de nueve a dos. La sala de estudio estará disponible, pero el préstamo de libros terminará a la una. El domingo permanecerá cerrada por mantenimiento.',
  'The public library will open on Saturday from nine to two. The study room will be available, but book lending will end at one. On Sunday it will remain closed for maintenance.',901),
 ('es','a2-writing-course-enquiry','sentence-formation','Escribir una consulta sobre un curso','Write a formal enquiry about a course.',
  'Buenos días: Estoy interesado en el curso de fotografía que comienza en marzo. ¿Podrían informarme sobre el horario, el precio y los materiales necesarios? También quisiera saber si hay clases los fines de semana. Muchas gracias.',
  'Good morning: I am interested in the photography course that begins in March. Could you tell me about the schedule, price and required materials? I would also like to know whether there are weekend classes. Thank you.',902),
 ('ja','a2-reading-community-event','reading-comprehension','地域のお知らせを読む','Read a community event notice for date, place and activity.',
  '町の図書館で、土曜日の午前十時から子どもの読書会があります。参加したい人は、金曜日までに受付で名前を書いてください。参加費は無料です。',
  'There will be a children’s reading group at the town library from 10 a.m. on Saturday. Anyone who wants to join should write their name at reception by Friday. Participation is free.',901),
 ('ja','a2-writing-plan-message','sentence-formation','予定を伝えるメッセージを書く','Write a message with a reason and alternative time.',
  '来週の打ち合わせですが、火曜日は病院へ行くので参加できません。水曜日の午後なら大丈夫です。資料は前の日までにメールで送ります。よろしくお願いします。',
  'About next week’s meeting: I cannot attend on Tuesday because I am going to the hospital. Wednesday afternoon works for me. I will send the materials by email by the previous day.',902),
 ('ko','a2-reading-class-announcement','reading-comprehension','수업 안내문 읽기','Read a class announcement for room, time and preparation.',
  '이번 주 금요일 한국어 수업은 2층 203호에서 열립니다. 수업은 오후 세 시에 시작합니다. 학생들은 지난주에 배운 단어를 복습하고 공책을 가져오세요.',
  'This Friday’s Korean class will be held in room 203 on the second floor. Class starts at 3 p.m. Students should review last week’s words and bring a notebook.',901),
 ('ko','a2-writing-appointment-message','sentence-formation','약속 변경 메시지 쓰기','Write a polite message changing an appointment.',
  '안녕하세요, 선생님. 오늘 갑자기 일이 생겨서 약속 시간에 갈 수 없습니다. 죄송합니다. 내일 오전이나 목요일 오후에 만나도 괜찮으실까요? 답장 부탁드립니다.',
  'Hello, teacher. Something urgent came up today, so I cannot make our appointment. I am sorry. Would tomorrow morning or Thursday afternoon be convenient? Please reply.',902),
 ('ta','a2-reading-bus-notice','reading-comprehension','பேருந்து அறிவிப்பைப் படித்தல்','Read a transport notice and identify a temporary route change.',
  'சாலைப் பணிகள் காரணமாக, இன்று மாலை ஆறு மணி முதல் எட்டு மணி வரை 20-வது பேருந்து பழைய சந்தை வழியாகச் செல்லாது. பயணிகள் நகர நூலகம் அருகிலுள்ள தற்காலிக நிறுத்தத்தைப் பயன்படுத்தவும்.',
  'Because of road work, bus route 20 will not pass through the old market from 6 p.m. to 8 p.m. today. Passengers should use the temporary stop near the city library.',901),
 ('ta','a2-writing-event-invitation','sentence-formation','நிகழ்ச்சிக்கான அழைப்பை எழுதுதல்','Write an invitation with event details and RSVP.',
  'வணக்கம் நண்பர்களே, வரும் ஞாயிற்றுக்கிழமை மாலை நான்கு மணிக்கு எங்கள் வீட்டில் சிறிய சந்திப்பு நடைபெறுகிறது. அனைவரும் வருகை தருமாறு அன்புடன் அழைக்கிறேன். வர முடிந்தால் சனிக்கிழமைக்குள் தெரிவிக்கவும்.',
  'Hello friends, a small get-together will take place at our home next Sunday at 4 p.m. I warmly invite everyone. Please let me know by Saturday if you can come.',902),
 ('hi','a2-reading-office-notice','reading-comprehension','कार्यालय की सूचना पढ़ना','Read an office notice for deadline and action.',
  'कार्यालय की सूचना: सभी कर्मचारियों को अपना पहचान-पत्र शुक्रवार तक जमा करना है। नया पहचान-पत्र अगले सोमवार से मिलेगा। किसी समस्या के लिए प्रशासन विभाग से संपर्क करें।',
  'Office notice: All employees must submit their identity cards by Friday. The new identity card will be available from next Monday. Contact administration if there is a problem.',901),
 ('hi','a2-writing-leave-request','sentence-formation','छुट्टी के लिए संदेश लिखना','Write a polite leave request with reason and dates.',
  'आदरणीय मैडम, मुझे पारिवारिक कारण से सोमवार और मंगलवार को छुट्टी चाहिए। मैं बुधवार को वापस आकर छूटा हुआ काम पूरा कर दूँगा। कृपया मेरी छुट्टी स्वीकार करें। धन्यवाद।',
  'Respected Madam, I need leave on Monday and Tuesday for a family reason. I will return on Wednesday and complete the pending work. Please approve my leave. Thank you.',902),
 ('zh','a2-reading-train-service','reading-comprehension','阅读火车站通知','Read a station notice for platform and boarding advice.',
  '通知：开往上海的列车今天改在五号站台上车，发车时间不变，仍是上午九点二十分。请乘客提前十分钟到达站台。',
  'Notice: Today, the train to Shanghai will board at platform five. Departure remains 9:20 a.m. Passengers should arrive ten minutes early.',901),
 ('zh','a2-writing-study-group-message','sentence-formation','写一条学习小组消息','Write a group message with time, place and preparation.',
  '大家好，我们想在星期六下午两点一起复习。地点是学校图书馆三楼。请大家带上课本和笔记。如果时间不方便，请今天晚上告诉我。',
  'Hello everyone, we would like to review together at 2 p.m. on Saturday. The place is the third floor of the school library. Please bring your textbook and notes. If inconvenient, tell me tonight.',902),
 ('ar','a2-reading-clinic-hours','reading-comprehension','قراءة إعلان مواعيد العيادة','Read a clinic schedule and identify the appointment procedure.',
  'إعلان: تستقبل العيادة المرضى من الأحد إلى الخميس، من الساعة الثامنة صباحًا حتى الثانية ظهرًا. يجب حجز موعد عبر الهاتف قبل الزيارة. العيادة مغلقة يوم الجمعة.',
  'Notice: The clinic receives patients Sunday to Thursday, from 8 a.m. until 2 p.m. An appointment must be booked by phone before visiting. The clinic is closed Friday.',901),
 ('ar','a2-writing-formal-enquiry','sentence-formation','كتابة استفسار رسمي','Write a formal enquiry requesting information and a reply.',
  'السادة المسؤولون، أودّ الاستفسار عن دورة اللغة التي ستبدأ الشهر القادم. هل يمكنكم إرسال معلومات عن المواعيد والرسوم وطريقة التسجيل؟ أشكركم على وقتكم، وأنتظر ردكم.',
  'Dear Sir/Madam, I would like to enquire about the language course starting next month. Could you send information about dates, fees and registration? Thank you for your time; I look forward to your reply.',902)
)
inserted as (
 insert into public.lessons
   (language_code,category_code,slug,level,title,summary,estimated_minutes,content,sort_order,is_published)
 select s.language_code,s.category_code,s.slug,'intermediate',s.title,s.summary,18,
        jsonb_build_object('sections',jsonb_build_array(
          jsonb_build_object('heading',s.title,'body',s.target_text,'examples',jsonb_build_array(jsonb_build_object('target',s.target_text,'translation',s.english_text))),
          jsonb_build_object('heading','Meaning and context','body',s.english_text,'examples',jsonb_build_array(jsonb_build_object('target',s.target_text,'translation',s.english_text)))
        )),
        s.sort_order,true
 from lesson_seed s
 on conflict (language_code,slug) do nothing
 returning id,language_code,slug
)
insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
select m.id,l.id,case when l.category_code='reading-comprehension' then 1 else 2 end,true
from public.lessons l
join public.curriculum_modules m
  on m.language_code=l.language_code
 and m.stage_code='reading-writing'
 and m.module_code='a2-reading-writing'
where l.slug in (
 'a2-reading-weekend-plan','a2-writing-invitation-email',
 'a2-reading-train-change','a2-writing-neighbour-message',
 'a2-reading-library-notice','a2-writing-course-enquiry',
 'a2-reading-community-event','a2-writing-plan-message',
 'a2-reading-class-announcement','a2-writing-appointment-message',
 'a2-reading-bus-notice','a2-writing-event-invitation',
 'a2-reading-office-notice','a2-writing-leave-request',
 'a2-reading-train-service','a2-writing-study-group-message',
 'a2-reading-clinic-hours','a2-writing-formal-enquiry'
)
on conflict (module_id,lesson_id) do nothing;
