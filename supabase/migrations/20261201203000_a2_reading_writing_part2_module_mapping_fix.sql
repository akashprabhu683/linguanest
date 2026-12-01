-- Repair module links for the second A2-B1 Reading & Writing batch.
insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
select m.id,l.id,case when l.sort_order=903 then 3 else 4 end,true
from public.lessons l
join public.curriculum_modules m
  on m.language_code=l.language_code
 and m.stage_code='reading-writing'
 and m.module_code='a2-reading-writing'
where l.sort_order in (903,904)
  and l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
  and l.slug like 'a2-%'
on conflict(module_id,lesson_id) do nothing;