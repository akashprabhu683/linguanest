-- Adds a B1–B2 meeting-facilitation lesson for all nine target languages.
-- Each lesson includes five exercise types and private answer keys.

with src(language_code,title,target,target2,target3,tokens) as (
 values
 ('fr','Animer une réunion et résumer les décisions','Pour résumer, nous avons décidé de reporter le lancement à lundi.','Qui peut préparer le compte rendu ?','Je vais vérifier les points en suspens avant demain.',array['Pour résumer,','nous avons décidé','de reporter le lancement','à lundi.']),
 ('de','Ein Meeting leiten und Entscheidungen zusammenfassen','Zusammenfassend haben wir beschlossen, den Start auf Montag zu verschieben.','Wer kann das Protokoll vorbereiten?','Ich prüfe die offenen Punkte bis morgen.',array['Zusammenfassend','haben wir beschlossen,','den Start','auf Montag zu verschieben.']),
 ('es','Dirigir una reunión y resumir los acuerdos','En resumen, hemos decidido aplazar el lanzamiento hasta el lunes.','¿Quién puede preparar el acta?','Revisaré los asuntos pendientes antes de mañana.',array['En resumen,','hemos decidido','aplazar el lanzamiento','hasta el lunes.']),
 ('ja','会議を進行し、決定事項をまとめる','まとめると、公開を月曜日まで延期することに決まりました。','議事録を準備できる人はいますか。','明日までに未解決の点を確認します。',array['まとめると、','公開を','月曜日まで','延期することに','決まりました。']),
 ('ko','회의를 진행하고 결정 사항을 요약하기','정리하면, 출시를 월요일까지 연기하기로 했습니다.','회의록을 준비할 수 있는 분이 있나요?','내일까지 미해결 사항을 확인하겠습니다.',array['정리하면,','출시를','월요일까지','연기하기로','했습니다.']),
 ('ta','கூட்டத்தை நடத்தி முடிவுகளைச் சுருக்குதல்','சுருக்கமாகச் சொன்னால், வெளியீட்டைத் திங்கட்கிழமை வரை ஒத்திவைக்க முடிவு செய்துள்ளோம்.','கூட்டக் குறிப்புகளை யார் தயாரிக்க முடியும்?','நாளைக்குள் நிலுவையில் உள்ள அம்சங்களைச் சரிபார்ப்பேன்.',array['சுருக்கமாகச் சொன்னால்,','வெளியீட்டை','திங்கட்கிழமை வரை','ஒத்திவைக்க','முடிவு செய்துள்ளோம்.']),
 ('hi','बैठक चलाना और निर्णयों का सार देना','संक्षेप में, हमने शुरुआत सोमवार तक टालने का फैसला किया है।','बैठक का विवरण कौन तैयार कर सकता है?','मैं कल तक बाकी मुद्दों की जाँच करूँगा।',array['संक्षेप में,','हमने फैसला किया है','शुरुआत को','सोमवार तक टालने का।']),
 ('zh','主持会议并总结决定','总的来说，我们决定将发布推迟到星期一。','谁可以准备会议纪要？','我会在明天之前核对未解决的问题。',array['总的来说，','我们决定','将发布','推迟到星期一。']),
 ('ar','إدارة الاجتماع وتلخيص القرارات','باختصار، قررنا تأجيل الإطلاق إلى يوم الاثنين.','من يستطيع إعداد محضر الاجتماع؟','سأراجع النقاط العالقة قبل الغد.',array['باختصار،','قررنا','تأجيل الإطلاق','إلى يوم الاثنين.'])
), src2 as (
 select s.*, 'To summarise, we have decided to postpone the launch until Monday.' translation,
 'Who can prepare the meeting notes?' translation2,
 'I will check the outstanding points before tomorrow.' translation3 from src s
), ins as (
 insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,content,sort_order,is_published)
 select s.language_code,'everyday-conversations','b1-facilitate-meeting','intermediate',s.title,
 'Lead a meeting, clarify responsibilities, and summarise agreed actions.',18,
 jsonb_build_object('sections',jsonb_build_array(
 jsonb_build_object('heading',s.title,'body',s.target || ' ' || s.target2 || ' ' || s.target3,'examples',jsonb_build_array(
 jsonb_build_object('target',s.target,'translation',s.translation),jsonb_build_object('target',s.target2,'translation',s.translation2),jsonb_build_object('target',s.target3,'translation',s.translation3))),
 jsonb_build_object('heading','Meeting facilitation strategy','body','A useful summary states the decision, confirms who owns each action, and gives a deadline. Invite clarification before closing the discussion.','examples',jsonb_build_array(
 jsonb_build_object('target',s.target,'translation',s.translation),jsonb_build_object('target',s.target2,'translation',s.translation2),jsonb_build_object('target',s.target3,'translation',s.translation3)))
 )),coalesce((select max(l.sort_order)+1 from public.lessons l where l.language_code=s.language_code and l.category_code='everyday-conversations'),1),true
 from src2 s on conflict(language_code,slug) do update set title=excluded.title,summary=excluded.summary,content=excluded.content
 returning id,language_code
), link as (
 insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
 select m.id,i.id,4,true from ins i join public.curriculum_modules m on m.language_code=i.language_code and m.stage_code='communication' and m.module_code='b1-discussion-skills'
 on conflict(lesson_id) do update set module_id=excluded.module_id,sort_order=excluded.sort_order
), ex as (
 select i.id lesson_id,s.* from ins i join src2 s using(language_code)
), new_ex as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select lesson_id,kind,prompt,opts,pos,hint from ex
 cross join lateral (values
 ('multiple_choice','What decision did the group make?',jsonb_build_array(translation,'Cancel the project permanently.','Move the meeting to next month.'),1,'Identify the decision and its timing.'),
 ('fill_blank','Choose the sentence that states the agreed decision.',jsonb_build_array(target),2,'Look for the sentence that introduces the summary.'),
 ('listening','What does the spoken sentence mean? “' || target || '”',jsonb_build_array(translation,translation2,translation3),3,'Listen for the decision about the launch date.'),
 ('matching','Match each meeting phrase with its meaning.',jsonb_build_array(jsonb_build_object('kind','left','items',jsonb_build_array(target,target2,target3)),jsonb_build_object('kind','right','items',jsonb_build_array(translation,translation2,translation3))),4,'Match each phrase to its English meaning.'),
 ('sentence_order','Arrange the chunks to form the meeting summary.',(select jsonb_agg(t order by n desc) from unnest(tokens) with ordinality u(t,n)),5,'Start with the phrase that introduces a summary.')
 ) v(kind,prompt,opts,pos,hint) returning id,lesson_id,exercise_type,options
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select e.id,
 case e.exercise_type
 when 'multiple_choice' then to_jsonb(e.options->>0)
 when 'fill_blank' then to_jsonb(e.options->>0)
 when 'listening' then to_jsonb(e.options->>0)
 when 'matching' then jsonb_build_object((e.options->0->'items'->>0),(e.options->1->'items'->>0),(e.options->0->'items'->>1),(e.options->1->'items'->>1),(e.options->0->'items'->>2),(e.options->1->'items'->>2))
 when 'sentence_order' then (select jsonb_agg(v order by ord desc) from jsonb_array_elements_text(e.options) with ordinality x(v,ord))
 end,'The answer identifies the agreed decision or preserves the intended meeting phrase order.'
from new_ex e
