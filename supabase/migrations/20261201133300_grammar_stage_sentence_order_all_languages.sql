begin;
with seed(language_code,slug,tokens,shuffled,target) as (
 values
 ('fr','describe-your-daily-routine', '["Le matin,","j’étudie","le français."]'::jsonb,'["le français.","Le matin,","j’étudie"]'::jsonb,'Le matin, j’étudie le français.'),
 ('fr','present-tense-er-verbs','["Nous","habitons","à Chennai."]'::jsonb,'["à Chennai.","Nous","habitons"]'::jsonb,'Nous habitons à Chennai.'),
 ('de','make-plans-and-invitations','["Hast du Lust,","ins Kino","zu gehen?"]'::jsonb,'["zu gehen?","Hast du Lust,","ins Kino"]'::jsonb,'Hast du Lust, ins Kino zu gehen?'),
 ('de','modal-verbs-koennen-und-muessen','["Wir","müssen","jetzt","gehen."]'::jsonb,'["gehen.","jetzt","Wir","müssen"]'::jsonb,'Wir müssen jetzt gehen.'),
 ('es','make-plans-and-invitations','["¿Quieres","ir","al cine?"]'::jsonb,'["al cine?","¿Quieres","ir"]'::jsonb,'¿Quieres ir al cine?'),
 ('es','ser-and-estar-in-context','["María","está","en casa."]'::jsonb,'["en casa.","María","está"]'::jsonb,'María está en casa.'),
 ('ja','make-plans-and-invitations','["いっしょに","映画を","見ませんか。"]'::jsonb,'["見ませんか。","いっしょに","映画を"]'::jsonb,'いっしょに映画を見ませんか。'),
 ('ja','te-form-and-requests','["ゆっくり","話して","ください。"]'::jsonb,'["ください。","ゆっくり","話して"]'::jsonb,'ゆっくり話してください。'),
 ('ko','make-weekend-plans','["주말에","뭐","해요?"]'::jsonb,'["해요?","주말에","뭐"]'::jsonb,'주말에 뭐 해요?'),
 ('ko','past-tense-어요','["저는","어제","공부했어요."]'::jsonb,'["공부했어요.","어제","저는"]'::jsonb,'저는 어제 공부했어요.'),
 ('ta','make-weekend-plans','["நாம்","சேர்ந்து","திரைப்படம்","பார்க்கலாமா?"]'::jsonb,'["பார்க்கலாமா?","திரைப்படம்","நாம்","சேர்ந்து"]'::jsonb,'நாம் சேர்ந்து திரைப்படம் பார்க்கலாமா?'),
 ('ta','tamil-past-tense','["நான்","பள்ளிக்குச்","சென்றேன்."]'::jsonb,'["சென்றேன்.","நான்","பள்ளிக்குச்"]'::jsonb,'நான் பள்ளிக்குச் சென்றேன்.'),
 ('hi','make-weekend-plans','["क्या हम","साथ में","फ़िल्म","देखें?"]'::jsonb,'["देखें?","फ़िल्म","क्या हम","साथ में"]'::jsonb,'क्या हम साथ में फ़िल्म देखें?'),
 ('hi','simple-past-tense','["मैंने","खाना","खाया।"]'::jsonb,'["खाया।","मैंने","खाना"]'::jsonb,'मैंने खाना खाया।'),
 ('zh','make-weekend-plans','["我们","一起","看电影","吧。"]'::jsonb,'["吧。","看电影","我们","一起"]'::jsonb,'我们一起看电影吧。'),
 ('zh','past-time-with-le','["我","吃了","饭。"]'::jsonb,'["饭。","我","吃了"]'::jsonb,'我吃了饭。'),
 ('ar','make-weekend-plans','["هل نذهب","إلى السينما","معًا؟"]'::jsonb,'["معًا؟","هل نذهب","إلى السينما"]'::jsonb,'هل نذهب إلى السينما معًا؟'),
 ('ar','past-tense-regular-verbs','["ذَهَبْتُ","إِلَى المَدْرَسَةِ."]'::jsonb,'["إِلَى المَدْرَسَةِ.","ذَهَبْتُ"]'::jsonb,'ذَهَبْتُ إِلَى المَدْرَسَةِ.')
), resolved as (
 select s.*,l.id lesson_id
 from seed s join public.lessons l on l.language_code=s.language_code and l.slug=s.slug
), inserted as (
 insert into public.lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select lesson_id,'sentence_order',
 'Arrange these chunks to form the correct sentence.',
 shuffled,7,'Use the grammar pattern and word order from this lesson.'
 from resolved
 on conflict(lesson_id,position) do update
 set exercise_type=excluded.exercise_type,prompt=excluded.prompt,options=excluded.options,hint=excluded.hint
 returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,to_jsonb(r.tokens::text),'Correct sentence: '||r.target
from inserted i join resolved r on r.lesson_id=i.lesson_id
on conflict(exercise_id) do update
set expected_answer=excluded.expected_answer,explanation=excluded.explanation;
commit;