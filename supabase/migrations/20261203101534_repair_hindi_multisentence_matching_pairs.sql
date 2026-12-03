with scoped as (
 select distinct l.id,l.language_code,
   coalesce(l.content #>> '{sections,0,body}',
            l.content #>> '{sections,0,examples,0,target}',
            l.content #>> '{sections,0,examples,0}') as target_text,
   coalesce(l.content #>> '{sections,0,examples,0,translation}',
            l.content #>> '{sections,1,examples,0,translation}',
            l.content #>> '{sections,1,examples,0}',
            l.content #>> '{sections,1,body}',
            l.summary) as translation_text
 from public.lessons l
 join public.curriculum_module_lessons ml on ml.lesson_id=l.id
 join public.curriculum_modules m on m.id=ml.module_id
 where l.language_code='hi'
 and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
),
left_parts as (
 select s.id, trim(x.part) as part, x.ord
 from scoped s
 cross join lateral regexp_split_to_table(s.target_text,'(?<=[.!?।！？؟])\s*') with ordinality x(part,ord)
 where nullif(trim(x.part),'') is not null
),
right_parts as (
 select s.id, trim(x.part) as part, x.ord
 from scoped s
 cross join lateral regexp_split_to_table(s.translation_text,'(?<=[.!?])\s*') with ordinality x(part,ord)
 where nullif(trim(x.part),'') is not null
),
pairs as (
 select l.id,l.ord,l.part as left_part,r.part as right_part
 from left_parts l join right_parts r on r.id=l.id and r.ord=l.ord
),
pair_data as (
 select id,count(*) as pair_count,
        jsonb_agg(to_jsonb(left_part || '::' || right_part) order by ord) as options,
        jsonb_object_agg(left_part,right_part) as answer
 from pairs group by id having count(*)>=2
),
upd as (
 update public.lesson_exercises e
 set prompt='Match each target-language sentence with its English meaning.',
     options=p.options,
     hint='Compare each sentence separately and use the meaning of its key phrase.'
 from pair_data p
 where e.lesson_id=p.id and e.position=4 and e.exercise_type='matching'
 returning e.id,p.answer
)
update private.lesson_exercise_answers a
set expected_answer=u.answer,
    explanation='Each target-language sentence is paired with the English sentence that carries the same meaning.'
from upd u where a.exercise_id=u.id;