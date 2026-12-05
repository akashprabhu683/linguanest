-- Attach the C1 professional dissent lesson to each language's Fluency & Mastery module.
insert into public.curriculum_module_lessons(module_id,lesson_id,sort_order,is_required)
select m.id,l.id,
       coalesce((select max(ml.sort_order)+1 from public.curriculum_module_lessons ml where ml.module_id=m.id),1),
       true
from public.lessons l
join public.curriculum_modules m
  on m.language_code=l.language_code
 and m.stage_code='fluency-mastery'
 and m.module_code='c1-fluency-mastery'
where l.slug='c1-professional-dissent-evidence'
  and not exists (select 1 from public.curriculum_module_lessons ml where ml.lesson_id=l.id);
