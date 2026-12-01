with authored(language_code,slug,tokens) as (
 values
 ('ja','basic-wa-and-desu', '["わたしは","学生です。"]'::jsonb),
 ('ja','desu-and-basic-sentences','["これは","本です。"]'::jsonb),
 ('ja','particles-wa-and-no','["これは","田中さんの","かばんです。"]'::jsonb),
 ('ja','introduce-yourself','["わたしは","アナです。"]'::jsonb),
 ('ja','introduce-your-family','["わたしの母は","先生です。"]'::jsonb),
 ('ja','talk-about-your-day','["わたしは","毎日","勉強します。"]'::jsonb),
 ('ko','basic-eun-neun-and-imnida','["저는","학생입니다."]'::jsonb),
 ('ko','이에요-and-예요','["저는","학생이에요."]'::jsonb),
 ('ko','topic-particle-eun-neun','["오늘은","날씨가","좋아요."]'::jsonb),
 ('ko','introduce-yourself','["저는","아나예요."]'::jsonb),
 ('ko','introduce-your-family','["우리 가족은","네 명이에요."]'::jsonb),
 ('ko','talk-about-your-day','["저는","매일","공부해요."]'::jsonb),
 ('zh','basic-shi-and-pronouns','["我是","学生。"]'::jsonb),
 ('zh','shi-basic-sentences','["这是","一本书。"]'::jsonb),
 ('zh','ma-questions-and-negation','["你","是学生","吗？"]'::jsonb),
 ('zh','introduce-yourself','["我","叫","安娜。"]'::jsonb),
 ('zh','introduce-your-family','["我家","有","四口人。"]'::jsonb),
 ('zh','talk-about-your-day','["我","每天","学习。"]'::jsonb)
), targets as (
 select l.id lesson_id,l.language_code,l.slug,a.tokens
 from authored a join lessons l on l.language_code=a.language_code and l.slug=a.slug
 join curriculum_module_lessons ml on ml.lesson_id=l.id
 join curriculum_modules m on m.id=ml.module_id
 where m.stage_code='grammar-sentences'
   and not exists (select 1 from lesson_exercises e where e.lesson_id=l.id and e.exercise_type='sentence_order')
), inserted as (
 insert into lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
 select t.lesson_id,'sentence_order',
   case t.language_code when 'ja' then 'Arrange these Japanese chunks to form the correct sentence.' when 'ko' then 'Arrange these Korean chunks to form the correct sentence.' else 'Arrange these Chinese chunks to form the correct sentence.' end,
   (select jsonb_agg(value order by random()) from jsonb_array_elements(t.tokens)),
   coalesce((select max(e.position) from lesson_exercises e where e.lesson_id=t.lesson_id),0)+1,
   'Pay attention to the natural word order and sentence ending.'
 from targets t
 returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,t.tokens,
 'The correct sequence follows the target language sentence pattern shown in this lesson.'
from inserted i join targets t on t.lesson_id=i.lesson_id;