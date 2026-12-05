-- Add a C1 lesson on adapting idioms and figurative language to audience and register.
with localized(language_code,title,target_text,translation_text,marker) as (
 values
 ('fr','Adapter les expressions idiomatiques au contexte','Dans une conversation informelle, cette décision a été accueillie à bras ouverts. En revanche, dans le compte rendu destiné au conseil, il serait préférable d’écrire qu’elle a reçu un accueil très favorable. L’expression imagée convient à l’échange oral, mais une formulation neutre rend le document professionnel plus précis et plus accessible à tous.','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','En revanche'),
 ('de','Redewendungen situationsgerecht verwenden','Im informellen Gespräch wurde die Entscheidung mit offenen Armen aufgenommen. Im Bericht für den Vorstand wäre es dagegen angemessener zu schreiben, dass sie sehr positiv aufgenommen wurde. Die bildhafte Wendung passt zum mündlichen Austausch, während eine sachliche Formulierung das professionelle Dokument präziser und für alle verständlicher macht.','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','dagegen'),
 ('es','Adaptar las expresiones idiomáticas al contexto','En una conversación informal, la decisión fue recibida con los brazos abiertos. En cambio, en el informe destinado al consejo, sería preferible escribir que tuvo una acogida muy favorable. La expresión figurada encaja en el intercambio oral, pero una formulación neutra hace que el documento profesional sea más preciso y accesible para todos.','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','En cambio'),
 ('ja','慣用表現を場面に合わせて使い分ける','くだけた会話では、この決定は諸手を挙げて歓迎されました。一方、役員会向けの報告書では、「非常に好意的に受け止められた」と書くほうが適切でしょう。比喩的な表現は口頭でのやり取りには合いますが、中立的な言い方にすれば、専門的な文書がより正確で誰にとっても分かりやすくなります。','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','一方'),
 ('ko','관용 표현을 상황에 맞게 조절하기','비공식적인 대화에서는 이 결정이 두 팔 벌려 환영받았습니다. 반면 이사회에 제출할 보고서에는 매우 긍정적인 반응을 얻었다고 쓰는 편이 더 적절합니다. 비유적인 표현은 구어체 대화에는 어울리지만, 중립적인 표현을 사용하면 전문 문서가 더 정확하고 누구나 이해하기 쉬워집니다.','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','반면'),
 ('ta','சூழலுக்கு ஏற்ப மரபுத்தொடர்களைப் பயன்படுத்துதல்','முறைசாரா உரையாடலில், இந்த முடிவு இருகரம் நீட்டி வரவேற்கப்பட்டது. ஆனால் நிர்வாகக் குழுவுக்கான அறிக்கையில், இது மிகவும் சாதகமாகப் பெறப்பட்டது என்று எழுதுவது பொருத்தமானது. உருவகமான தொடர் பேச்சுவழக்கிற்கு ஏற்றது; நடுநிலையான சொற்றொடர் தொழில்முறை ஆவணத்தைத் துல்லியமாகவும் அனைவருக்கும் எளிதாகவும் மாற்றுகிறது.','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','ஆனால்'),
 ('hi','संदर्भ के अनुसार मुहावरों का प्रयोग करना','अनौपचारिक बातचीत में इस निर्णय का खुली बाँहों से स्वागत किया गया। इसके विपरीत, बोर्ड के लिए तैयार रिपोर्ट में यह लिखना अधिक उचित होगा कि इसे बहुत सकारात्मक प्रतिक्रिया मिली। मुहावरेदार अभिव्यक्ति मौखिक बातचीत के अनुकूल है, लेकिन तटस्थ भाषा पेशेवर दस्तावेज़ को अधिक सटीक और सभी के लिए सुलभ बनाती है।','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','इसके विपरीत'),
 ('zh','根据语境调整习语表达','在非正式谈话中，这项决定受到了热烈欢迎。不过，在提交给董事会的报告中，最好写成“获得了非常积极的回应”。形象化的表达适合口头交流，而中性的措辞能让专业文件更加准确，也更便于所有读者理解。','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','不过'),
 ('ar','تكييف التعابير الاصطلاحية حسب السياق','في محادثة غير رسمية، لاقى هذا القرار ترحيباً واسعاً. أما في التقرير الموجّه إلى مجلس الإدارة، فمن الأفضل القول إنه حظي باستجابة إيجابية للغاية. يناسب التعبير المجازي الحديث الشفهي، بينما تجعل الصياغة المحايدة الوثيقة المهنية أدق وأسهل فهماً للجميع.','In an informal conversation, this decision was welcomed with open arms. In the report for the board, however, it would be better to write that it received a very positive response. The figurative expression suits spoken conversation, but neutral wording makes the professional document more precise and accessible to everyone.','أما')
),
created as (
 insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,content,sort_order,is_published)
 select x.language_code,b.category_code,'c1-adapt-idioms-to-register',b.level,x.title,
 'Recognise figurative language, assess audience and register, and replace idioms with precise neutral wording when appropriate.',
 18,
 jsonb_build_object('sections',jsonb_build_array(
  jsonb_build_object('heading',x.title,'body',x.target_text,'examples',jsonb_build_array(jsonb_build_object('target',x.target_text,'translation',x.translation_text))),
  jsonb_build_object('heading','Register and audience','body','Idioms can create warmth, humour, or emphasis, but their effect depends on audience, medium, and purpose. A phrase that sounds natural in conversation may seem vague or overly casual in a formal report.','examples',jsonb_build_array(jsonb_build_object('target',x.target_text,'translation',x.translation_text))),
  jsonb_build_object('heading','Choosing a precise alternative','body','Do not remove every figurative expression automatically. First decide whether it adds useful meaning. When precision and broad accessibility matter more, replace it with a neutral phrase that preserves the intended evaluation without adding exaggeration.','examples',jsonb_build_array(jsonb_build_object('target',x.target_text,'translation',x.translation_text)))
 )),
 110 + row_number() over(order by x.language_code),true
 from localized x
 cross join lateral (select category_code,level from public.lessons where language_code=x.language_code and slug='c1-qualify-evidence-claims' limit 1) b
 returning id,language_code
),
exercise_data as (select c.id,x.target_text,x.translation_text,x.marker from created c join localized x using(language_code)),
inserted as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select id,typ,prompt,opts,pos,hint
 from exercise_data d
 cross join lateral (values
  ('multiple_choice','Which interpretation best explains why the wording changes between the two situations?',jsonb_build_array(d.translation_text,'Idioms are always incorrect and must never be used.','Formal reports should exaggerate positive reactions.'),1,'Consider audience, purpose, and the difference between spoken and formal written communication.'),
  ('fill_blank','Complete the passage with the contrast marker: '||replace(d.target_text,d.marker,'____'),jsonb_build_array(d.marker),2,'The missing expression signals a contrast between informal speech and a formal report.'),
  ('listening','Listen to: “'||d.target_text||'” and identify the speaker’s recommendation.',jsonb_build_array('Use figurative wording in conversation but prefer a precise neutral expression in the formal report.','Remove all idioms from every kind of communication.','Use more figurative language in formal reports to sound persuasive.'),3,'The recommendation is context-sensitive, not an absolute ban on idioms.'),
  ('matching','Match each communication context with the most suitable style.',jsonb_build_array('Informal conversation::Natural idiomatic expression','Board report::Precise neutral wording','Mixed audience::Clear wording with limited unexplained idioms'),4,'Choose the style that serves the reader and purpose.'),
  ('sentence_order','Arrange the editing decisions in a logical sequence.',jsonb_build_array('Identify the audience and purpose','Decide whether the idiom adds useful meaning','Choose a precise alternative if clarity requires it','Check that the revised wording preserves the intended meaning'),5,'Analyse context before replacing language, then verify meaning.')
 ) v(typ,prompt,opts,pos,hint)
 returning id,exercise_type,options
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select id,
 case exercise_type when 'multiple_choice' then options->0 when 'fill_blank' then options->0 when 'listening' then options->0
 when 'matching' then jsonb_build_object('Informal conversation','Natural idiomatic expression','Board report','Precise neutral wording','Mixed audience','Clear wording with limited unexplained idioms')
 when 'sentence_order' then options end,
 case exercise_type
  when 'multiple_choice' then 'The lesson recommends adapting language to audience and purpose rather than treating idioms as universally wrong.'
  when 'fill_blank' then 'This marker introduces the contrast between an informal expression and the more neutral wording suited to a formal report.'
  when 'listening' then 'The speaker preserves the meaning while adapting the register to the audience.'
  when 'matching' then 'Register choices depend on audience, purpose, and how easily readers will understand the expression.'
  when 'sentence_order' then 'Good editing begins with context, evaluates the expression, selects a suitable alternative, and checks that the meaning remains intact.'
 end
from inserted;

insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
select m.id,l.id,
       coalesce((select max(ml.sort_order)+1 from public.curriculum_module_lessons ml where ml.module_id=m.id),1),
       true
from public.lessons l
join public.curriculum_modules m
  on m.language_code=l.language_code
 and m.stage_code='fluency-mastery'
 and m.module_code='c1-fluency-mastery'
where l.slug='c1-adapt-idioms-to-register'
  and not exists (select 1 from public.curriculum_module_lessons ml where ml.lesson_id=l.id);
