-- Bring every valid legacy beginner/elementary lesson into the structured
-- six-stage curriculum without changing its lesson content or learner history.
-- The one malformed French advanced vocabulary draft is unpublished, not deleted.

update public.lessons
set is_published = false,
    updated_at = now()
where language_code = 'fr'
  and slug = 'hgfaurfybcgfgw-iufhonid--1o3ue'
  and is_published = true;

with target_languages(language_code) as (
  values ('fr'),('de'),('es'),('ja'),('ko'),('ta'),('hi'),('zh'),('ar')
),
module_definitions as (
  select language_code, 'foundations'::text as stage_code,
    'legacy-foundations-pronunciation-reading'::text as module_code,
    'Sound and first-reading practice'::text as title,
    'Build confidence with beginner pronunciation patterns and short first readings.'::text as description,
    jsonb_build_array('Recognise common sound and spelling patterns','Read short beginner texts','Connect written forms with familiar meanings') as learning_outcomes,
    jsonb_build_object('source','preserved legacy beginner lessons','levels',jsonb_build_array('beginner'),'categories',jsonb_build_array('pronunciation','reading-comprehension')) as content_outline
  from target_languages
  union all
  select language_code, 'words',
    'legacy-a1-vocabulary-and-phrases',
    'Everyday vocabulary and spoken phrases',
    'Expand practical A1 vocabulary and use familiar words in short everyday exchanges.',
    jsonb_build_array('Recall useful everyday vocabulary','Use words in short practical exchanges','Connect vocabulary with familiar situations'),
    jsonb_build_object('source','preserved legacy beginner and elementary lessons','levels',jsonb_build_array('beginner','elementary'),'categories',jsonb_build_array('vocabulary','everyday-conversations'))
  from target_languages
  union all
  select language_code, 'grammar-sentences',
    'legacy-a2-spoken-practice',
    'A2 spoken patterns and pronunciation',
    'Practise connected speech and short conversational patterns at elementary level.',
    jsonb_build_array('Recognise connected-speech patterns','Use polite conversational structures','Apply pronunciation in short exchanges'),
    jsonb_build_object('source','preserved legacy elementary lessons','levels',jsonb_build_array('elementary'),'categories',jsonb_build_array('everyday-conversations','pronunciation'))
  from target_languages
  union all
  select language_code, 'reading-writing',
    'legacy-a2-reading-practice',
    'Elementary reading practice',
    'Build reading confidence with short practical texts and familiar everyday information.',
    jsonb_build_array('Identify key details in short texts','Understand practical everyday information','Read for a clear purpose'),
    jsonb_build_object('source','preserved legacy elementary lessons','levels',jsonb_build_array('elementary'),'categories',jsonb_build_array('reading-comprehension'))
  from target_languages
),
inserted_modules as (
  insert into public.curriculum_modules(
    language_code,stage_code,module_code,title,description,learning_outcomes,
    content_outline,sort_order,status
  )
  select d.language_code,d.stage_code,d.module_code,d.title,d.description,
    d.learning_outcomes,d.content_outline,
    coalesce((select max(m.sort_order) from public.curriculum_modules m
      where m.language_code=d.language_code and m.stage_code=d.stage_code),0)+1,
    'available'
  from module_definitions d
  on conflict (language_code,module_code) do update set
    stage_code=excluded.stage_code,
    title=excluded.title,
    description=excluded.description,
    learning_outcomes=excluded.learning_outcomes,
    content_outline=excluded.content_outline,
    status='available',
    updated_at=now()
  returning id,language_code,module_code
),
eligible_lessons as (
  select l.id as lesson_id,l.language_code,
    case
      when l.level='beginner' and l.category_code in ('pronunciation','reading-comprehension')
        then 'legacy-foundations-pronunciation-reading'
      when (l.level='beginner' and l.category_code in ('vocabulary','everyday-conversations'))
        or (l.level='elementary' and l.category_code='vocabulary')
        then 'legacy-a1-vocabulary-and-phrases'
      when l.level='elementary' and l.category_code in ('everyday-conversations','pronunciation')
        then 'legacy-a2-spoken-practice'
      when l.level='elementary' and l.category_code='reading-comprehension'
        then 'legacy-a2-reading-practice'
    end as module_code,
    l.sort_order
  from public.lessons l
  where l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and l.is_published
    and l.level in ('beginner','elementary')
    and l.category_code in ('pronunciation','reading-comprehension','vocabulary','everyday-conversations')
    and not exists(select 1 from public.curriculum_module_lessons old where old.lesson_id=l.id)
),
ranked_lessons as (
  select e.*,row_number() over(partition by e.language_code,e.module_code order by e.sort_order,e.lesson_id) as module_order
  from eligible_lessons e where e.module_code is not null
)
insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
select m.id,r.lesson_id,r.module_order,true
from ranked_lessons r
join inserted_modules m on m.language_code=r.language_code and m.module_code=r.module_code
on conflict do nothing;
