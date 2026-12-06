-- Complete the repairs for the small set of matching and sentence-order
-- exercises whose original source sentences did not split on punctuation alone.

with source_rows as (
  select e.id as exercise_id,l.language_code,l.slug,
    coalesce(l.content #>> '{sections,0,examples,0,target}',l.content #>> '{sections,0,body}') as target_text,
    coalesce(l.content #>> '{sections,0,examples,0,translation}',l.content #>> '{sections,1,examples,0,translation}') as translation_text
  from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
  where l.is_published and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and e.exercise_type='matching' and e.position=4
    and l.slug in ('a2-concession-and-condition','c1-adapt-register-to-audience')
),
parts as (
  select s.*,
    case
      when slug='a2-concession-and-condition' and language_code='ko' then
        array[
          btrim(left(target_text,strpos(target_text,'신뢰할 수 있는')-1)),
          btrim(substr(target_text,strpos(target_text,'신뢰할 수 있는')))
        ]
      when slug='c1-adapt-register-to-audience' and language_code='ko' then
        regexp_split_to_array(target_text,',')
      when slug='c1-adapt-register-to-audience' and language_code='zh' then
        regexp_split_to_array(target_text,'；')
      else regexp_split_to_array(target_text,'[,،，、]')
    end as target_parts,
    case
      when slug='a2-concession-and-condition' then regexp_split_to_array(translation_text,',')
      else regexp_split_to_array(translation_text,'[.]')
    end as translation_parts
  from source_rows s
),
pair_rows as (
  select exercise_id,ord,btrim(target_parts[ord]) as left_part,btrim(translation_parts[ord]) as right_part
  from parts
  cross join lateral generate_series(1,least(cardinality(target_parts),cardinality(translation_parts))) ord
  where nullif(btrim(target_parts[ord]),'') is not null and nullif(btrim(translation_parts[ord]),'') is not null
),
pair_data as (
  select exercise_id,
    jsonb_agg(to_jsonb(left_part || '::' || right_part) order by ord) as options,
    jsonb_object_agg(left_part,right_part) as answer
  from pair_rows group by exercise_id having count(*)>=2
),
updated as (
  update public.lesson_exercises e
  set options=p.options,prompt='Match each target-language segment with its English meaning.',
      hint='Match each clause separately, using the meaning of the complete expression.'
  from pair_data p where e.id=p.exercise_id
  returning e.id,p.answer
)
update private.lesson_exercise_answers a
set expected_answer=u.answer,
    explanation='Each target-language segment is paired with the corresponding English meaning.'
from updated u where a.exercise_id=u.id;

with source_rows as (
  select e.id as exercise_id,l.language_code,l.slug,
    coalesce(l.content #>> '{sections,0,examples,0,target}',l.content #>> '{sections,0,body}') as target_text
  from public.lesson_exercises e join public.lessons l on l.id=e.lesson_id
  where l.is_published and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and e.exercise_type='sentence_order' and e.position=5
    and l.slug in ('a2-concession-and-condition','a2-indirect-polite-requests',
      'a2-reading-training-announcement','a2-reading-travel-advisory','a2-writing-information-request')
),
parts as (
  select s.*,
    case
      when language_code='ko' and slug='a2-concession-and-condition' then
        array[
          btrim(left(target_text,strpos(target_text,'신뢰할 수 있는')-1)),
          btrim(substr(target_text,strpos(target_text,'신뢰할 수 있는')))
        ]
      when language_code='ar' and slug='a2-indirect-polite-requests' then
        regexp_split_to_array(target_text,'؟')
      when language_code='hi' then regexp_split_to_array(target_text,'।')
      when language_code='ar' then regexp_split_to_array(target_text,'،')
      when language_code='ja' then regexp_split_to_array(target_text,'、')
      when language_code='zh' then regexp_split_to_array(target_text,'，')
      else regexp_split_to_array(target_text,'[,،，、;；]')
    end as raw_chunks
  from source_rows s
),
chunk_data as (
  select exercise_id,
    array(select btrim(x) from unnest(raw_chunks) x where nullif(btrim(x),'') is not null) as clean_chunks
  from parts
),
updated as (
  update public.lesson_exercises e
  set options=to_jsonb(c.clean_chunks),
      prompt='Arrange the sentence segments in the correct order.',
      hint='Use the meaning and grammar of each segment to rebuild the complete sentence or passage.'
  from chunk_data c
  where e.id=c.exercise_id and cardinality(c.clean_chunks)>=2
  returning e.id,c.clean_chunks
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(u.clean_chunks),
    explanation='The segments form the complete target-language sentence or passage in this order.'
from updated u where a.exercise_id=u.id;