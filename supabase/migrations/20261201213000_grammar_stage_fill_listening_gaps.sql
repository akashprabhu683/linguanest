with lesson_examples as (
  select l.id as lesson_id, l.language_code, l.slug, l.title,
         jsonb_agg(jsonb_build_object('target', ex.value->>'target','translation',ex.value->>'translation') order by ex.ord) as examples
  from lessons l
  join curriculum_module_lessons ml on ml.lesson_id=l.id
  join curriculum_modules m on m.id=ml.module_id
  cross join lateral jsonb_array_elements(coalesce(l.content->'sections','[]'::jsonb)) with ordinality s(section, section_ord)
  cross join lateral jsonb_array_elements(coalesce(s.section->'examples','[]'::jsonb)) with ordinality ex(value, ord)
  where m.stage_code='grammar-sentences'
    and m.module_code in ('a1-core-grammar','a1-sentence-building')
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and nullif(ex.value->>'target','') is not null
    and nullif(ex.value->>'translation','') is not null
  group by l.id,l.language_code,l.slug,l.title
  having count(*) >= 2
), normalized as (
  select lesson_id, language_code, slug, title,
         (select jsonb_agg(x) from (select value x from jsonb_array_elements(examples) limit 4) q) as examples
  from lesson_examples
), needed as (
  select n.*, typ.exercise_type,
         row_number() over(partition by n.lesson_id order by typ.exercise_type) as type_rank,
         (select coalesce(max(position),0) from lesson_exercises e where e.lesson_id=n.lesson_id) as max_position
  from normalized n
  cross join (values ('fill_blank'),('listening')) typ(exercise_type)
  where not exists (select 1 from lesson_exercises e where e.lesson_id=n.lesson_id and e.exercise_type=typ.exercise_type)
), payload as (
  select lesson_id, exercise_type, max_position + type_rank as position,
    case when exercise_type='fill_blank'
      then 'Choose the target-language sentence that means: ' || (examples->0->>'translation')
      else 'Listen to “' || (examples->0->>'target') || '” and choose its meaning.'
    end as prompt,
    case when exercise_type='fill_blank'
      then (select jsonb_agg(value->>'target') from jsonb_array_elements(examples))
      else (select jsonb_agg(value->>'translation') from jsonb_array_elements(examples))
    end as options,
    case when exercise_type='fill_blank' then examples->0->>'target' else examples->0->>'translation' end as answer,
    case when exercise_type='fill_blank'
      then 'The matching target-language sentence is ' || (examples->0->>'target') || '.'
      else 'The spoken phrase means ' || (examples->0->>'translation') || '.'
    end as explanation,
    case when exercise_type='fill_blank'
      then 'Use the English meaning to identify the matching target-language sentence.'
      else 'Listen carefully to the target-language phrase, then select its English meaning.'
    end as hint
  from needed
), inserted as (
  insert into lesson_exercises (lesson_id, exercise_type, prompt, options, position, hint)
  select lesson_id, exercise_type, prompt, options, position, hint
  from payload
  returning id, lesson_id, exercise_type
)
insert into private.lesson_exercise_answers (exercise_id, expected_answer, explanation)
select i.id, to_jsonb(p.answer), p.explanation
from inserted i
join payload p on p.lesson_id=i.lesson_id and p.exercise_type=i.exercise_type;