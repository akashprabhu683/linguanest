with stage_lessons as (
 select distinct l.id,l.language_code,
   coalesce(l.content #>> '{sections,0,body}',
            l.content #>> '{sections,0,examples,0,target}',
            l.content #>> '{sections,0,examples,0}') as target_text
 from public.lessons l
 join public.curriculum_module_lessons ml on ml.lesson_id=l.id
 join public.curriculum_modules m on m.id=ml.module_id
 where l.language_code in ('ja','zh')
 and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
),
tokens as (
 select *,
  (regexp_match(target_text,
    case when language_code='ja' then '(は|が|を|に|で|と|も|へ)'
         else '(的|了|在|对|和|但|因|应|将)' end))[1] as token
 from stage_lessons
 where target_text is not null
),
upd as (
 update public.lesson_exercises e
 set prompt='Complete the sentence by choosing the missing grammatical word: ' ||
      regexp_replace(t.target_text,t.token,'____'),
     options=jsonb_build_array(t.token),
     hint='Notice how this short grammatical word connects the surrounding parts of the sentence.'
 from tokens t
 where e.lesson_id=t.id and e.position=2 and e.exercise_type='fill_blank'
 and t.token is not null
 returning e.id,t.token
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(u.token),
    explanation='This grammatical word connects the surrounding parts of the sentence and helps express its intended meaning.'
from upd u where a.exercise_id=u.id;