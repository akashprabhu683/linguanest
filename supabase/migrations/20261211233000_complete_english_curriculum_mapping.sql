-- Phase 3: complete the English lesson map across the available curriculum stages.
-- Existing lesson content, exercises, and learner progress are preserved.

update public.curriculum_language_stages
set status = 'available'
where language_code = 'en'
  and stage_code in ('words', 'grammar-sentences', 'reading-writing', 'communication')
  and status <> 'available';

with module_definitions(stage_code, module_code, title, description, sort_order, categories) as (
  values
    ('words', 'en-a1-vocabulary', 'Everyday vocabulary', 'Learn useful words and phrases for familiar situations.', 1, array['vocabulary']::text[]),
    ('grammar-sentences', 'en-a1-grammar-sentences', 'Grammar and sentence building', 'Understand essential grammar and build clear everyday sentences.', 1, array['grammar','sentence-formation']::text[]),
    ('reading-writing', 'en-a1-reading', 'Reading comprehension', 'Understand short texts and practical written information.', 1, array['reading-comprehension']::text[]),
    ('communication', 'en-a1-communication-pronunciation', 'Speaking, listening and pronunciation', 'Practise everyday conversations and clear pronunciation.', 1, array['everyday-conversations','pronunciation']::text[])
),
upserted_modules as (
  insert into public.curriculum_modules (
    language_code, stage_code, module_code, title, description,
    learning_outcomes, content_outline, sort_order, status
  )
  select
    'en', d.stage_code, d.module_code, d.title, d.description,
    case d.stage_code
      when 'words' then jsonb_build_array('Understand common everyday words','Use vocabulary in familiar contexts')
      when 'grammar-sentences' then jsonb_build_array('Recognise essential grammar patterns','Build correct statements and questions')
      when 'reading-writing' then jsonb_build_array('Identify key information in short texts','Understand practical written messages')
      else jsonb_build_array('Understand everyday exchanges','Practise clear pronunciation and listening')
    end,
    jsonb_build_object('source','existing published English lessons','categories',to_jsonb(d.categories)),
    d.sort_order, 'available'
  from module_definitions d
  on conflict (language_code, module_code) do update
    set stage_code = excluded.stage_code,
        title = excluded.title,
        description = excluded.description,
        learning_outcomes = excluded.learning_outcomes,
        content_outline = excluded.content_outline,
        sort_order = excluded.sort_order,
        status = 'available',
        updated_at = now()
  returning id, language_code, module_code
),
lesson_targets as (
  select
    l.id as lesson_id,
    l.language_code,
    case
      when l.category_code = 'vocabulary' then 'en-a1-vocabulary'
      when l.category_code in ('grammar','sentence-formation') then 'en-a1-grammar-sentences'
      when l.category_code = 'reading-comprehension' then 'en-a1-reading'
      when l.category_code in ('everyday-conversations','pronunciation') then 'en-a1-communication-pronunciation'
    end as module_code,
    l.sort_order,
    l.created_at
  from public.lessons l
  where l.language_code = 'en'
    and l.is_published = true
    and l.category_code in ('vocabulary','grammar','sentence-formation','reading-comprehension','everyday-conversations','pronunciation')
    and not exists (
      select 1 from public.curriculum_module_lessons existing
      where existing.lesson_id = l.id
    )
),
ranked_targets as (
  select
    t.*,
    row_number() over (
      partition by t.module_code
      order by t.sort_order, t.created_at, t.lesson_id
    ) as module_order
  from lesson_targets t
  where t.module_code is not null
)
insert into public.curriculum_module_lessons (module_id, lesson_id, sort_order, is_required)
select m.id, t.lesson_id, t.module_order::smallint, true
from ranked_targets t
join upserted_modules m
  on m.language_code = t.language_code
 and m.module_code = t.module_code
on conflict do nothing;
