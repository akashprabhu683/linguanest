with source_examples as (
  select l.id lesson_id,l.language_code,l.slug,l.title,ex.value->>'target' target,
         row_number() over(partition by l.id order by s.section_ord,ex.ord) rn
  from lessons l
  join curriculum_module_lessons ml on ml.lesson_id=l.id
  join curriculum_modules m on m.id=ml.module_id
  cross join lateral jsonb_array_elements(coalesce(l.content->'sections','[]'::jsonb)) with ordinality s(section,section_ord)
  cross join lateral jsonb_array_elements(coalesce(s.section->'examples','[]'::jsonb)) with ordinality ex(value,ord)
  where m.stage_code='grammar-sentences'
    and m.module_code in ('a1-core-grammar','a1-sentence-building')
    and l.language_code in ('fr','de','es','ko','ta','hi','ar')
    and nullif(ex.value->>'target','') is not null
    and coalesce(ex.value->>'target','') ~ '[[:space:]]'
    and not exists(select 1 from lesson_exercises e where e.lesson_id=l.id and e.exercise_type='sentence_order')
), chosen as (
  select * from source_examples where rn=1
), tokenized as (
  select c.*, array_agg(t.token order by t.ord) as correct_tokens
  from chosen c
  cross join lateral regexp_split_to_table(trim(c.target),'[[:space:]]+') with ordinality t(token,ord)
  group by c.lesson_id,c.language_code,c.slug,c.title,c.target,c.rn
  having count(*) >= 3
), payload as (
  select lesson_id,
         (select coalesce(max(position),0)+1 from lesson_exercises e where e.lesson_id=t.lesson_id) position,
         correct_tokens,
         (select array_agg(x order by ord desc) from unnest(correct_tokens) with ordinality u(x,ord)) as shuffled_tokens,
         target
  from tokenized t
), inserted as (
  insert into lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
  select lesson_id,'sentence_order',
         'Arrange the ' || case when target ~ '[ء-ي]' then 'Arabic' when target ~ '[அ-௺]' then 'Tamil' when target ~ '[ऀ-ॿ]' then 'Hindi' when target ~ '[가-힯]' then 'Korean' when target ~ '[À-ÿ]' then 'French' when target ~ '[Ä-ž]' then 'German' else 'Spanish' end || ' words to form the correct sentence.',
         to_jsonb(shuffled_tokens),position,
         'Use the sentence pattern and word order taught in this lesson.'
  from payload
  returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,to_jsonb(p.correct_tokens),
       'The correct sentence is: ' || p.target
from inserted i join payload p on p.lesson_id=i.lesson_id;