with stage_lessons as (
 select distinct l.id,l.language_code,
   coalesce(l.content #>> '{sections,0,body}',
            l.content #>> '{sections,0,examples,0,target}',
            l.content #>> '{sections,0,examples,0}') as target_text
 from public.lessons l
 join public.curriculum_module_lessons ml on ml.lesson_id=l.id
 join public.curriculum_modules m on m.id=ml.module_id
 where l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
 and m.stage_code in ('grammar-sentences','reading-writing','communication','fluency-mastery')
),
non_cjk as (
 select *, (regexp_split_to_array(trim(target_text),'\\s+'))[3] as raw_token
 from stage_lessons
 where language_code not in ('ja','zh') and target_text is not null
),
tokens as (
 select *, regexp_replace(raw_token,'^[[:punct:]]+|[[:punct:]]+$','','g') as token
 from non_cjk where raw_token is not null
),
upd as (
 update public.lesson_exercises e
 set prompt='Complete the sentence with the missing word: ' ||
      regexp_replace(t.target_text,t.token,'____','i'),
     options=jsonb_build_array(t.token),
     hint='Use the surrounding words and the meaning of the sentence to identify the missing word.'
 from tokens t
 where e.lesson_id=t.id and e.position=2 and e.exercise_type='fill_blank'
 and length(t.token)>=2 and t.target_text ~* t.token
 returning e.id,t.token
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(u.token),
    explanation='The missing word is “' || u.token || '”. The surrounding words provide the grammatical and meaning clues.'
from upd u where a.exercise_id=u.id;