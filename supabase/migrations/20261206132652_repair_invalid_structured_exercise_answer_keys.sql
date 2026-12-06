-- Normalize legacy structured answer keys to JSON values understood by
-- submit_lesson_exercise. Matching pairs are rebuilt from their displayed
-- left::right options; sentence order is rebuilt from its saved sequence.

with invalid_matching as (
  select e.id as exercise_id,e.options
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id=e.id
  where l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and l.is_published
    and e.exercise_type='matching'
    and jsonb_typeof(a.expected_answer)='string'
    and not pg_input_is_valid(a.expected_answer #>> '{}','jsonb')
),
matching_answers as (
  select im.exercise_id,
    jsonb_object_agg(
      split_part(o.value,'::',1),
      substring(o.value from position('::' in o.value)+2)
    ) as expected_answer
  from invalid_matching im
  cross join lateral jsonb_array_elements_text(im.options) o(value)
  where position('::' in o.value)>0
  group by im.exercise_id
  having count(*)>=2
),
fixed_matching as (
  update private.lesson_exercise_answers a
  set expected_answer=m.expected_answer,
      explanation=coalesce(nullif(a.explanation,''),'Each target-language expression is paired with its corresponding meaning.')
  from matching_answers m
  where a.exercise_id=m.exercise_id
  returning a.exercise_id
),
invalid_sentence_order as (
  select e.id as exercise_id,l.slug,a.expected_answer #>> '{}' as stored_text
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join private.lesson_exercise_answers a on a.exercise_id=e.id
  where l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and l.is_published
    and e.exercise_type='sentence_order'
    and jsonb_typeof(a.expected_answer)='string'
    and not pg_input_is_valid(a.expected_answer #>> '{}','jsonb')
),
sentence_sequences as (
  select exercise_id,
    case
      when position('|' in stored_text)>0 then string_to_array(stored_text,'|')
      when position(',' in stored_text)>0 then string_to_array(stored_text,',')
      when slug='asking-for-directions' then array['Où','est','la pharmacie','?']::text[]
      when slug='french-final-letters-and-liaison' then array['vous','avez']::text[]
      when slug='read-a-short-message' then array['À','bientôt','!']::text[]
      else null::text[]
    end as raw_sequence
  from invalid_sentence_order
),
sentence_answers as (
  select exercise_id,
    to_jsonb(array(
      select btrim(part)
      from unnest(raw_sequence) with ordinality x(part,ord)
      where nullif(btrim(part),'') is not null
      order by ord
    )) as expected_answer
  from sentence_sequences
  where cardinality(raw_sequence)>=2
),
fixed_sentence_order as (
  update private.lesson_exercise_answers a
  set expected_answer=s.expected_answer,
      explanation=coalesce(nullif(a.explanation,''),'The segments form the complete sentence or passage in this order.')
  from sentence_answers s
  where a.exercise_id=s.exercise_id
  returning a.exercise_id
)
select
  (select count(*) from fixed_matching) as matching_keys_repaired,
  (select count(*) from fixed_sentence_order) as sentence_order_keys_repaired;
