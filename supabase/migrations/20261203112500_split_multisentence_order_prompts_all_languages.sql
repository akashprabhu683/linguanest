-- Split selected multi-sentence sentence-order prompts into meaningful chunks.
-- Single-sentence prompts remain untouched; answer keys follow the resulting chunk array.
with candidates as (
  select e.id, l.slug, l.language_code,
         e.options->0->>0 as sentence
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  join public.curriculum_module_lessons cml on cml.lesson_id=l.id
  where e.exercise_type='sentence_order'
    and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and l.slug in ('b1-respond-to-criticism','c1-adapt-register-to-audience')
    and jsonb_typeof(e.options)='array'
    and jsonb_typeof(e.options->0)='array'
    and jsonb_array_length(e.options)=1
    and jsonb_array_length(e.options->0)=1
), split as (
  select id, array(
    select btrim(part)
    from unnest(regexp_split_to_array(
      sentence,
      case
        when language_code='ko' and slug='c1-adapt-register-to-audience' then '[,，]+'
        else '[.!?؟。！？；;]+'
      end
    )) as part
    where btrim(part) <> ''
  ) as chunks
  from candidates
)
update public.lesson_exercises e
set options=jsonb_build_array(to_jsonb(s.chunks))
from split s
where e.id=s.id and cardinality(s.chunks)>=2;

update private.lesson_exercise_answers a
set expected_answer=e.options->0
from public.lesson_exercises e
where e.id=a.exercise_id
  and e.exercise_type='sentence_order'
  and exists (
    select 1 from public.lessons l
    where l.id=e.lesson_id
      and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
      and l.slug in ('b1-respond-to-criticism','c1-adapt-register-to-audience')
  )
  and jsonb_typeof(e.options)='array'
  and jsonb_array_length(e.options)=1
  and jsonb_typeof(e.options->0)='array'
  and jsonb_array_length(e.options->0)>=2;
