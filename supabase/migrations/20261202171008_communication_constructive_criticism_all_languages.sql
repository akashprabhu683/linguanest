with localized(language_code,title,summary,phrase,meaning,wrong1,wrong2) as (
 values
 ('fr','Répondre à une critique de façon constructive','Reconnaître une remarque utile, demander un exemple précis et proposer une amélioration.','Je comprends votre remarque. Pourriez-vous me donner un exemple précis ? Je vais revoir cette partie et vous proposer une amélioration.','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','Votre remarque est inutile et je ne changerai rien.','Je suis entièrement d’accord, même sans comprendre le problème.'),
 ('de','Konstruktiv auf Kritik reagieren','Nützliches Feedback anerkennen, um ein konkretes Beispiel bitten und eine Verbesserung vorschlagen.','Ich verstehe Ihren Hinweis. Könnten Sie mir ein konkretes Beispiel nennen? Ich werde diesen Teil überarbeiten und eine Verbesserung vorschlagen.','I understand your feedback. Could you give me a specific example? I will revise this part and suggest an improvement.','Ihr Hinweis ist nutzlos, und ich werde nichts ändern.','Ich stimme völlig zu, obwohl ich das Problem nicht verstehe.'),
 ('es','Responder a las críticas de forma constructiva','Reconocer los comentarios útiles, pedir un ejemplo concreto y proponer una mejora.','Entiendo tu comentario. ¿Podrías darme un ejemplo concreto? Revisaré esta parte y propondré una mejora.','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','Tu comentario no sirve y no voy a cambiar nada.','Estoy totalmente de acuerdo aunque no entiendo el problema.'),
 ('ja','批判に建設的に対応する','意見を受け止め、具体例を尋ね、改善案を示す表現を学びます。','ご指摘の内容は理解しました。具体的な例を挙げていただけますか。この部分を見直し、改善案を提案します。','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','その意見は役に立たないので、何も変えません。','問題は分かりませんが、全面的に賛成します。'),
 ('ko','비판에 건설적으로 대응하기','유용한 피드백을 인정하고 구체적인 예를 요청한 뒤 개선책을 제안합니다.','말씀하신 의견을 이해했습니다. 구체적인 예를 들어 주시겠어요? 이 부분을 검토하고 개선안을 제안하겠습니다.','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','그 의견은 쓸모없으니 아무것도 바꾸지 않겠습니다.','문제를 이해하지 못했지만 전적으로 동의합니다.'),
 ('ta','விமர்சனத்திற்குக் கட்டுமானமான பதிலளித்தல்','பயனுள்ள கருத்தை ஏற்று, குறிப்பிட்ட உதாரணம் கேட்டு, மேம்பாட்டை முன்மொழியுங்கள்.','உங்கள் கருத்தைப் புரிந்துகொண்டேன். ஒரு குறிப்பிட்ட உதாரணம் தர முடியுமா? இந்தப் பகுதியை மறுபரிசீலனை செய்து மேம்பாட்டை முன்மொழிகிறேன்.','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','உங்கள் கருத்து பயனற்றது; நான் எதையும் மாற்ற மாட்டேன்.','பிரச்சினை புரியாவிட்டாலும் முழுமையாக ஒப்புக்கொள்கிறேன்.'),
 ('hi','आलोचना का रचनात्मक जवाब देना','उपयोगी प्रतिक्रिया स्वीकार करें, ठोस उदाहरण माँगें और सुधार का सुझाव दें।','मैं आपकी बात समझता हूँ। क्या आप कोई ठोस उदाहरण दे सकते हैं? मैं इस हिस्से की समीक्षा करके सुधार का सुझाव दूँगा।','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','आपकी बात बेकार है और मैं कुछ नहीं बदलूँगा।','समस्या समझे बिना मैं पूरी तरह सहमत हूँ।'),
 ('zh','建设性地回应批评','认可有用的反馈，询问具体例子，并提出改进方案。','我理解您的意见。您能举一个具体的例子吗？我会重新检查这一部分，并提出改进方案。','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','您的意见毫无用处，我什么也不会改。','我不明白问题，但我完全同意。'),
 ('ar','الرد على النقد بطريقة بنّاءة','تقبّل الملاحظات المفيدة واطلب مثالاً محدداً واقترح تحسيناً.','أتفهم ملاحظتك. هل يمكنك إعطائي مثالاً محدداً؟ سأراجع هذا الجزء وأقترح تحسيناً.','I understand your feedback. Could you give me a specific example? I will review this part and suggest an improvement.','ملاحظتك غير مفيدة ولن أغيّر شيئاً.','أوافق تماماً رغم أنني لا أفهم المشكلة.')
),
inserted as (
 insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,content,sort_order,is_published)
 select x.language_code,'everyday-conversations','b1-respond-to-criticism','intermediate',x.title,x.summary,12,
 jsonb_build_object('sections',jsonb_build_array(
  jsonb_build_object('heading','Acknowledge the feedback','body',x.phrase,'examples',jsonb_build_array(x.phrase)),
  jsonb_build_object('heading','Keep the discussion specific','body','Ask for an observable example, then explain the next action you will take.','examples',jsonb_build_array(x.meaning))
 )),
 coalesce((select max(l2.sort_order)+1 from public.lessons l2 where l2.language_code=x.language_code and l2.category_code='everyday-conversations'),1),true
 from localized x
 returning id,language_code
),
module_links as (
 insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
 select m.id,i.id,coalesce((select max(cml.sort_order)+1 from public.curriculum_module_lessons cml where cml.module_id=m.id),1),true
 from inserted i join public.curriculum_modules m on m.language_code=i.language_code and m.stage_code='communication' and m.module_code='b1-discussion-skills'
 returning lesson_id
),
exercise_rows as (
 select i.id as lesson_id,x.language_code,x.phrase,x.meaning,x.wrong1,x.wrong2
 from inserted i join localized x using(language_code)
),
new_exercises as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select e.lesson_id,v.exercise_type,v.prompt,v.options,v.position,v.hint
 from exercise_rows e
 cross join lateral (values
 ('multiple_choice','Choose the most constructive response.',jsonb_build_array(e.phrase,e.wrong1,e.wrong2),1,'Acknowledge the feedback and ask for a specific example.'),
 ('fill_blank','Complete the response with the full target-language sentence.',jsonb_build_array(e.phrase),2,'Use the sentence that acknowledges the feedback and offers a next step.'),
 ('listening','Listen to the target-language response and choose its meaning.',jsonb_build_array(e.meaning,'The speaker rejects the feedback and refuses to make changes.','The speaker agrees without understanding the issue.'),3,'Listen for acknowledgement, a request for an example, and a proposed review.'),
 ('matching','Match each response strategy with its purpose.',jsonb_build_array(jsonb_build_object('kind','left','items',jsonb_build_array('Acknowledge the comment','Ask for a concrete example','Propose a review')) ,jsonb_build_object('kind','right','items',jsonb_build_array('Show that you have heard the feedback','Make the issue clear and observable','Explain the next practical action'))),4,'Match each conversational move to its function.'),
 ('sentence_order','Arrange the response in the correct order.',jsonb_build_array(jsonb_build_array(e.phrase)),5,'Keep the acknowledgement, request, and action in a natural sequence.')
 ) v(exercise_type,prompt,options,position,hint)
 returning id,lesson_id,exercise_type
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select ne.id,
 case ne.exercise_type
  when 'multiple_choice' then to_jsonb(e.phrase)
  when 'fill_blank' then to_jsonb(e.phrase)
  when 'listening' then to_jsonb(e.meaning)
  when 'matching' then jsonb_build_object('Acknowledge the comment','Show that you have heard the feedback','Ask for a concrete example','Make the issue clear and observable','Propose a review','Explain the next practical action')
  else to_jsonb(jsonb_build_array(e.phrase))
 end,
 case ne.exercise_type
  when 'multiple_choice' then 'A constructive reply acknowledges the feedback, asks for an example, and identifies a next step.'
  when 'fill_blank' then 'This complete localized response combines acknowledgement, clarification, and a practical improvement.'
  when 'listening' then 'The speaker responds calmly, requests a specific example, and commits to reviewing the work.'
  when 'matching' then 'These three moves keep feedback discussions specific, respectful, and action-oriented.'
  else 'The complete response follows a clear sequence: acknowledge, clarify, and act.'
 end
from new_exercises ne join exercise_rows e on e.lesson_id=ne.lesson_id;