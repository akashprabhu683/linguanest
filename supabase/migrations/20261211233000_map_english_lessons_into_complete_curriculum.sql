-- Phase 3: expose the existing English lesson catalogue through the same
-- six-stage curriculum structure used by the additional languages.
-- Existing lesson content, exercises and learner progress are preserved.

with module_definitions (
  stage_code, module_code, title, description, sort_order,
  learning_outcomes, content_outline, category_codes
) as (
  values
    (
      'words',
      'en-a1-vocabulary',
      'Everyday words and useful vocabulary',
      'Build a practical foundation of common English words and expressions.',
      1,
      jsonb_build_array(
        'Recognise and use common everyday words',
        'Connect words with meanings and familiar situations',
        'Use vocabulary in short practical contexts'
      ),
      jsonb_build_object('level', 'A1', 'focus', 'vocabulary'),
      array['vocabulary']::text[]
    ),
    (
      'grammar-sentences',
      'en-a1-grammar-and-sentences',
      'Grammar and sentence building',
      'Understand essential grammar patterns and use them to form clear English sentences.',
      1,
      jsonb_build_array(
        'Recognise essential beginner grammar patterns',
        'Use pronouns, verbs and articles accurately',
        'Build statements, questions and negative sentences'
      ),
      jsonb_build_object('level', 'A1', 'focus', 'grammar and sentence formation'),
      array['grammar', 'sentence-formation']::text[]
    ),
    (
      'reading-writing',
      'en-a1-reading-comprehension',
      'Reading and understanding short texts',
      'Read short English texts and identify useful information and key details.',
      1,
      jsonb_build_array(
        'Understand short beginner texts',
        'Identify key details and familiar information',
        'Read practical messages and notices'
      ),
      jsonb_build_object('level', 'A1', 'focus', 'reading comprehension'),
      array['reading-comprehension']::text[]
    ),
    (
      'communication',
      'en-a1-pronunciation-and-conversations',
      'Pronunciation and everyday conversations',
      'Practise common English sound patterns and use them in everyday interactions.',
      1,
      jsonb_build_array(
        'Recognise common English pronunciation patterns',
        'Practise word stress and common sound endings',
        'Use familiar expressions in everyday conversations'
      ),
      jsonb_build_object('level', 'A1', 'focus', 'pronunciation and everyday conversations'),
      array['pronunciation', 'everyday-conversations']::text[]
    )
),
upserted_modules as (
  insert into public.curriculum_modules (
    language_code, stage_code, module_code, title, description,
    learning_outcomes, content_outline, sort_order, status
  )
  select
    'en', d.stage_code, d.module_code, d.title, d.description,
    d.learning_outcomes, d.content_outline, d.sort_order, 'available'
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
  returning id, language_code, stage_code, module_code
),
eligible_lessons as (
  select
    l.id as lesson_id,
    d.module_code,
    l.category_code,
    l.sort_order,
    l.title
  from public.lessons l
  join module_definitions d
    on l.category_code = any(d.category_codes)
  where l.language_code = 'en'
    and l.is_published = true
    and not exists (
      select 1
      from public.curriculum_module_lessons existing
      where existing.lesson_id = l.id
    )
),
ranked_lessons as (
  select
    e.lesson_id,
    m.id as module_id,
    row_number() over (
      partition by e.module_code
      order by e.category_code, e.sort_order, e.title, e.lesson_id
    )::smallint as module_sort_order
  from eligible_lessons e
  join upserted_modules m
    on m.language_code = 'en'
   and m.module_code = e.module_code
)
insert into public.curriculum_module_lessons (
  module_id, lesson_id, sort_order, is_required
)
select module_id, lesson_id, module_sort_order, true
from ranked_lessons
on conflict (lesson_id) do nothing;

-- Only stages with published English lessons are made available.
-- Fluency and Mastery remains planned until its own lessons are authored.
update public.curriculum_language_stages
set status = 'available'
where language_code = 'en'
  and stage_code in ('words', 'grammar-sentences', 'reading-writing', 'communication')
  and status <> 'available';

update public.curriculum_modules
set status = 'available',
    updated_at = now()
where language_code = 'en'
  and stage_code in ('words', 'grammar-sentences', 'reading-writing', 'communication')
  and status <> 'available';
