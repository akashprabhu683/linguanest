-- Convert legacy matching left/right groups to the flat pair format consumed by LearningHub.
with normalized as (
  select e.id,
         jsonb_agg(to_jsonb(l.value || '::' || r.value) order by l.ordinality) as pair_options
  from public.lesson_exercises e
  join public.lessons lesson on lesson.id=e.lesson_id
  cross join lateral jsonb_array_elements(e.options) with ordinality as groups(group_data, group_ord)
  cross join lateral jsonb_array_elements_text(groups.group_data->'items') with ordinality as l(value, ordinality)
  join lateral jsonb_array_elements_text(
    (select g2.group_data->'items'
     from jsonb_array_elements(e.options) with ordinality as g2(group_data, group_ord)
     where g2.group_data->>'kind'='right'
     limit 1)
  ) with ordinality as r(value, ordinality) on r.ordinality=l.ordinality
  where lesson.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
    and e.exercise_type='matching'
    and jsonb_typeof(e.options)='array'
    and jsonb_typeof(e.options->0)='object'
    and groups.group_data->>'kind'='left'
  group by e.id
)
update public.lesson_exercises e
set options=n.pair_options
from normalized n
where e.id=n.id;
