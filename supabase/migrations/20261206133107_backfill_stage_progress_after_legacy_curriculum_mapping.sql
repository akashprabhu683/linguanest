-- Recalculate stage summaries for existing target-language learners after
-- the legacy lessons were attached to their curriculum modules.

do $backfill$
declare
  v_row record;
begin
  for v_row in
    select distinct lp.user_id,lp.lesson_id
    from public.lesson_progress lp
    join public.lessons l on l.id=lp.lesson_id
    where l.language_code in ('fr','de','es','ja','ko','ta','hi','zh','ar')
      and l.is_published
      and exists (
        select 1
        from public.curriculum_module_lessons cml
        join public.curriculum_modules m on m.id=cml.module_id
        join public.curriculum_language_stages s
          on s.language_code=m.language_code and s.stage_code=m.stage_code
        where cml.lesson_id=l.id
          and cml.is_required=true
          and m.status='available'
          and s.status='available'
      )
  loop
    perform private.recalculate_learner_stage_progress(v_row.user_id,v_row.lesson_id);
  end loop;
end;
$backfill$;
