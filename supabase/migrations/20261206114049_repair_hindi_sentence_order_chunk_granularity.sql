-- Replace oversized Hindi word-level sentence-order tasks with
-- sentence-level chunks derived from the published lesson text.

with source_rows as (
  select e.id as exercise_id,
    l.content #>> '{sections,0,examples,0,target}' as target_text
  from public.lesson_exercises e
  join public.lessons l on l.id=e.lesson_id
  where l.language_code='hi'
    and l.slug in ('a2-writing-leave-request','a2-reading-office-notice')
    and e.exercise_type='sentence_order'
),
chunk_data as (
  select exercise_id,
    array(
      select btrim(part) || '।'
      from unnest(regexp_split_to_array(target_text,'।')) with ordinality x(part,ord)
      where nullif(btrim(part),'') is not null
      order by ord
    ) as chunks
  from source_rows
),
updated as (
  update public.lesson_exercises e
  set options=to_jsonb(c.chunks),
      prompt='Arrange the sentences to rebuild the complete text.',
      hint='Read each sentence for its role in the notice or request, then place the sentences in a natural order.'
  from chunk_data c
  where e.id=c.exercise_id and cardinality(c.chunks)>=2
  returning e.id,c.chunks
)
update private.lesson_exercise_answers a
set expected_answer=to_jsonb(u.chunks),
    explanation='The sentences follow the order of the original Hindi notice or request.'
from updated u
where a.exercise_id=u.id;
