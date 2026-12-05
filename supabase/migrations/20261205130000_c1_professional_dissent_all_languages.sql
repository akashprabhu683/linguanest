-- Add a C1 lesson on evidence-calibrated professional disagreement in all nine target languages.
with localized(language_code,title,target_text,translation_text,focus_word) as (
 values
 ('fr','Rédiger une objection professionnelle nuancée','Je partage l’objectif de cette proposition, mais les éléments disponibles ne permettent pas encore d’en confirmer la faisabilité. Avant de l’adopter, je recommande un essai limité, assorti de critères de réussite mesurables et d’un examen des risques.','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','éléments'),
 ('de','Einen differenzierten fachlichen Einwand formulieren','Ich unterstütze das Ziel dieses Vorschlags, doch die verfügbaren Belege bestätigen seine Umsetzbarkeit noch nicht. Vor der Einführung empfehle ich einen begrenzten Versuch mit messbaren Erfolgskriterien und einer Prüfung der Risiken.','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','Belege'),
 ('es','Formular una objeción profesional matizada','Comparto el objetivo de esta propuesta, pero las pruebas disponibles todavía no confirman su viabilidad. Antes de adoptarla, recomiendo una prueba limitada, con criterios de éxito medibles y una revisión de los riesgos.','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','pruebas'),
 ('ja','専門的で慎重な異論を述べる','この提案の目的には賛成ですが、入手できる証拠だけでは、まだ実現可能性を確認できません。採用する前に、測定可能な成功基準とリスクの検討を伴う小規模な試行を勧めます。','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','証拠'),
 ('ko','전문적이고 균형 잡힌 반대 의견 제시하기','이 제안의 목표에는 동의하지만, 현재 उपलब्ध한 근거만으로는 실행 가능성을 아직 확인할 수 없습니다. 도입하기 전에 측정 가능한 성공 기준과 위험 검토를 포함한 제한적인 시범 운영을 권합니다.','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','근거'),
 ('ta','தொழில்முறையான சமநிலையான மறுப்பை முன்வைத்தல்','இந்த முன்மொழிவின் நோக்கத்தை நான் ஆதரிக்கிறேன்; ஆனால் கிடைக்கும் ஆதாரங்கள் அதன் செயல்திறனை இன்னும் உறுதிப்படுத்தவில்லை. இதை ஏற்றுக்கொள்வதற்கு முன், அளவிடக்கூடிய வெற்றி அளவுகோல்களுடனும் இடர் மதிப்பீட்டுடனும் வரையறுக்கப்பட்ட சோதனையைப் பரிந்துரைக்கிறேன்.','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','ஆதாரங்கள்'),
 ('hi','संतुलित पेशेवर असहमति व्यक्त करना','मैं इस प्रस्ताव के उद्देश्य का समर्थन करता हूँ, लेकिन उपलब्ध साक्ष्य अभी इसकी व्यवहार्यता की पुष्टि नहीं करते। इसे अपनाने से पहले, मैं मापने योग्य सफलता मानदंडों और जोखिमों की समीक्षा के साथ सीमित परीक्षण की सिफारिश करता हूँ।','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','साक्ष्य'),
 ('zh','提出有分寸的专业异议','我赞同这项提议的目标，但现有证据尚不足以确认其可行性。在采纳之前，我建议先进行小范围试点，并设定可衡量的成功标准，同时评估相关风险。','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','证据'),
 ('ar','صياغة اعتراض مهني متوازن','أؤيد الهدف من هذا المقترح، لكن الأدلة المتاحة لا تؤكد جدواه بعد. قبل اعتماده، أوصي بتجربة محدودة تتضمن معايير نجاح قابلة للقياس ومراجعة للمخاطر.','I support the objective of this proposal, but the available evidence does not yet establish its feasibility. Before adopting it, I recommend a limited trial with measurable success criteria and a review of the risks.','الأدلة')
),
created as (
 insert into public.lessons(language_code,category_code,slug,level,title,summary,estimated_minutes,content,sort_order,is_published)
 select x.language_code, base.category_code,'c1-professional-dissent-evidence',base.level,x.title,
 'Express disagreement without dismissing a shared goal; distinguish support, evidence limits, and a proportionate next step.',
 18,
 jsonb_build_object('sections',jsonb_build_array(
   jsonb_build_object('heading',x.title,'body',x.target_text,'examples',jsonb_build_array(jsonb_build_object('target',x.target_text,'translation',x.translation_text))),
   jsonb_build_object('heading','Language in context','body','A nuanced objection has three moves: affirm the shared objective, state precisely what the evidence does not establish, and propose a bounded way to reduce uncertainty. Avoid presenting a limitation as proof that the proposal will fail.','examples',jsonb_build_array(jsonb_build_object('target',x.target_text,'translation',x.translation_text))),
   jsonb_build_object('heading','Register and reasoning','body','Use concessive framing to maintain cooperation. Calibrate certainty: “does not yet establish” is narrower than “is impossible”. Make the next step testable by naming a limited trial, measurable criteria, and a risk review.','examples',jsonb_build_array(jsonb_build_object('target',x.target_text,'translation',x.translation_text)))
  )),
  90 + row_number() over(order by x.language_code),true
 from localized x
 cross join lateral (select category_code,level from public.lessons where language_code=x.language_code and slug='c1-qualify-evidence-claims' limit 1) base
 returning id,language_code
),
exercise_data as (
 select c.id,c.language_code,x.title,x.target_text,x.translation_text,x.focus_word
 from created c join localized x using(language_code)
),
inserted as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select id, typ, prompt, opts, pos, hint
 from exercise_data d
 cross join lateral (values
  ('multiple_choice','Which interpretation preserves the speaker’s qualified disagreement?',jsonb_build_array(d.translation_text,'I reject the proposal because it cannot work.','The proposal has already been proven successful.'),1,'Look for support for the goal, a limit on the evidence, and a measured next step.'),
  ('fill_blank','Complete the target-language sentence with the key evidence word: '||d.target_text,jsonb_build_array(d.focus_word),2,'Choose the word referring to the evidence or grounds for the claim.'),
  ('listening','Listen to: “'||d.target_text||'” and choose the most accurate interpretation.',jsonb_build_array(d.translation_text,'The speaker rejects the objective and refuses further discussion.','The speaker says the proposal is already proven and should be adopted immediately.'),3,'The speaker supports the objective but asks for a limited test before adoption.'),
  ('matching','Match each idea with its role in the argument.',jsonb_build_array('Support the objective::Maintain common ground','Evidence is not yet sufficient::Qualify the claim','Run a limited trial::Reduce uncertainty'),4,'Each phrase performs a different rhetorical function.'),
  ('sentence_order','Arrange the argument moves in a coherent order.',jsonb_build_array('Affirm the shared objective','Identify what the evidence does not yet establish','Recommend a limited trial with measurable criteria'),5,'Move from common ground to limitation, then to a constructive next step.')
 ) as v(typ,prompt,opts,pos,hint)
 returning id,lesson_id,exercise_type,options,position
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,
 case i.exercise_type
  when 'multiple_choice' then i.options->0
  when 'fill_blank' then i.options->0
  when 'listening' then i.options->0
  when 'matching' then jsonb_build_object(
   'Support the objective','Maintain common ground',
   'Evidence is not yet sufficient','Qualify the claim',
   'Run a limited trial','Reduce uncertainty')
  when 'sentence_order' then i.options
 end,
 case i.exercise_type
  when 'multiple_choice' then 'The correct interpretation preserves cooperation, accurately limits the claim, and proposes a proportionate test.'
  when 'fill_blank' then 'This is the key word that identifies the evidence on which the claim depends.'
  when 'listening' then 'The speaker does not reject the goal; the speaker distinguishes the goal from the evidence needed to justify adoption.'
  when 'matching' then 'A strong professional objection establishes common ground, qualifies the evidence, and offers a way forward.'
  when 'sentence_order' then 'A coherent argument first establishes common ground, then explains the evidential limitation, and finally proposes a test.'
 end
from inserted i;
