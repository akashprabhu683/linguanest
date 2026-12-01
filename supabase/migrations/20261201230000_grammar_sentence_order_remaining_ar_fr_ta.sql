with authored(language_code,slug,tokens) as (
 values
 ('ar','basic-pronouns-and-noun-sentences','["أنا","طالب."]'::jsonb),
 ('ar','definite-article-al','["البيت","كبير."]'::jsonb),
 ('ar','introduce-your-family','["هذه","أمي."]'::jsonb),
 ('ar','simple-nominal-sentences','["الكتاب","جديد."]'::jsonb),
 ('fr','french-articles-un-une-le-la','["un","livre"]'::jsonb),
 ('ta','basic-pronouns-and-sentences','["நான்","மாணவர்"]'::jsonb)
), targets as (
 select l.id lesson_id,l.language_code,a.tokens
 from authored a join lessons l on l.language_code=a.language_code and l.slug=a.slug
 join curriculum_module_lessons ml on ml.lesson_id=l.id
 join curriculum_modules m on m.id=ml.module_id
 where m.stage_code='grammar-sentences'
 and not exists(select 1 from lesson_exercises e where e.lesson_id=l.id and e.exercise_type='sentence_order')
), inserted as (
 insert into lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select lesson_id,'sentence_order',
 case language_code when 'ar' then 'Arrange these Arabic chunks to form the correct sentence.' when 'fr' then 'Arrange these French words to form the correct phrase.' else 'Arrange these Tamil words to form the correct sentence.' end,
 (select jsonb_agg(value order by random()) from jsonb_array_elements(tokens)),
 coalesce((select max(e.position) from lesson_exercises e where e.lesson_id=targets.lesson_id),0)+1,
 'Use the word order and pattern taught in this lesson.'
 from targets returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,t.tokens,'This is the correct target-language word order for the example taught in this lesson.'
from inserted i join targets t on t.lesson_id=i.lesson_id;