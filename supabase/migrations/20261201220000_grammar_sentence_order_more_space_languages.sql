with candidates as (
  select l.id lesson_id,l.language_code,l.slug,ex.value->>'target' target,
         array_agg(t.token order by t.ord) correct_tokens,
         row_number() over(partition by l.id order by s.section_ord,ex.ord) rn
  from lessons l
  join curriculum_module_lessons ml on ml.lesson_id=l.id
  join curriculum_modules m on m.id=ml.module_id
  cross join lateral jsonb_array_elements(coalesce(l.content->'sections','[]'::jsonb)) with ordinality s(section,section_ord)
  cross join lateral jsonb_array_elements(coalesce(s.section->'examples','[]'::jsonb)) with ordinality ex(value,ord)
  cross join lateral regexp_split_to_table(trim(ex.value->>'target'),'[[:space:]]+') with ordinality t(token,ord)
  where m.stage_code='grammar-sentences'
    and m.module_code in ('a1-core-grammar','a1-sentence-building')
    and l.language_code in ('ar','de','es','fr','hi','ta')
    and nullif(ex.value->>'target','') is not null
    and not exists(select 1 from lesson_exercises e where e.lesson_id=l.id and e.exercise_type='sentence_order')
  group by l.id,l.language_code,l.slug,ex.value->>'target',s.section_ord,ex.ord
  having count(*) >= 3
), chosen as (select * from candidates where rn=1),
payload as (
  select lesson_id,language_code,target,correct_tokens,
         (select array_agg(x order by ord desc) from unnest(correct_tokens) with ordinality u(x,ord)) shuffled_tokens,
         (select coalesce(max(position),0)+1 from lesson_exercises e where e.lesson_id=c.lesson_id) position
  from chosen c
), inserted as (
  insert into lesson_exercises(lesson_id,exercise_type,prompt,options,position,hint)
  select lesson_id,'sentence_order',
    'Arrange the ' || case language_code when 'ar' then 'Arabic' when 'de' then 'German' when 'es' then 'Spanish' when 'fr' then 'French' when 'hi' then 'Hindi' else 'Tamil' end || ' words to form the correct sentence.',
    to_jsonb(shuffled_tokens),position,'Use the sentence pattern and word order taught in this lesson.'
  from payload returning id,lesson_id
)
insert into private.lesson_exercise_answers(exercise_id,expected_answer,explanation)
select i.id,to_jsonb(p.correct_tokens),'The correct sentence is: '||p.target
from inserted i join payload p on p.lesson_id=i.lesson_id;