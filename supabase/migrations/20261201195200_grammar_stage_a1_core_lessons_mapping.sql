insert into public.curriculum_modules
  (language_code, stage_code, module_code, title, description, learning_outcomes, content_outline, sort_order, status)
select p.language_code, 'grammar-sentences',
       case when c.category_code = 'grammar' then 'a1-core-grammar' else 'a1-sentence-building' end,
       case when c.category_code = 'grammar' then 'Core grammar patterns' else 'Sentence building practice' end,
       case when c.category_code = 'grammar' then 'Build accurate everyday sentences using essential beginner grammar patterns.' else 'Combine familiar words into useful statements, questions and short descriptions.' end,
       case when c.category_code = 'grammar'
         then '["Recognise common grammatical patterns","Choose accurate forms in everyday contexts","Apply grammar in short sentences"]'::jsonb
         else '["Build clear everyday sentences","Form simple questions and descriptions","Use familiar sentence patterns in context"]'::jsonb end,
       jsonb_build_object('source','existing beginner lesson library','category',c.category_code,'stage_alignment','A1 review within A1-A2 grammar'),
       coalesce((select max(mx.sort_order) from public.curriculum_modules mx
                 where mx.language_code=p.language_code and mx.stage_code='grammar-sentences'),0)
         + case when c.category_code='grammar' then 1 else 2 end,
       'planned'
from (select distinct language_code from public.curriculum_language_profiles where language_code <> 'en') p
cross join (values ('grammar'),('sentence-formation')) as c(category_code)
where exists (
  select 1 from public.lessons l
  where l.language_code=p.language_code and l.level='beginner'
    and l.category_code=c.category_code and l.is_published=true
    and l.slug not like '%foundation%' and l.slug not like '%-a1-%'
)
on conflict (language_code,module_code) do nothing;

insert into public.curriculum_module_lessons (module_id, lesson_id, sort_order, is_required)
select m.id, l.id,
       row_number() over (partition by m.id order by l.sort_order, l.slug)::integer,
       true
from public.curriculum_modules m
join public.lessons l
  on l.language_code=m.language_code
 and l.level='beginner'
 and l.category_code = case
   when m.module_code='a1-core-grammar' then 'grammar'
   when m.module_code='a1-sentence-building' then 'sentence-formation'
 end
where m.stage_code='grammar-sentences'
  and m.module_code in ('a1-core-grammar','a1-sentence-building')
  and l.is_published=true
  and l.slug not like '%foundation%'
  and l.slug not like '%-a1-%'
on conflict (module_id,lesson_id) do nothing;