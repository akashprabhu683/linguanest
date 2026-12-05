create or replace function private.recalculate_learner_stage_progress(p_user_id uuid,p_lesson_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_language_code text; v_stage_code text; v_total integer:=0; v_completed integer:=0; v_started_at timestamptz; v_has_progress boolean:=false;
begin
 select l.language_code,m.stage_code into v_language_code,v_stage_code
 from public.lessons l
 join public.curriculum_module_lessons cml on cml.lesson_id=l.id
 join public.curriculum_modules m on m.id=cml.module_id
 join public.curriculum_language_stages s on s.language_code=m.language_code and s.stage_code=m.stage_code
 where l.id=p_lesson_id and l.is_published=true and cml.is_required=true and m.status='available' and s.status='available' limit 1;
 if v_language_code is null or v_stage_code is null then return; end if;
 select count(*)::integer,
 count(*) filter(where lp.status='completed' and lp.completed_at is not null)::integer,
 min(lp.started_at),coalesce(bool_or(lp.user_id is not null),false)
 into v_total,v_completed,v_started_at,v_has_progress
 from public.curriculum_module_lessons cml
 join public.curriculum_modules m on m.id=cml.module_id
 join public.lessons l on l.id=cml.lesson_id and l.is_published=true
 left join public.lesson_progress lp on lp.lesson_id=l.id and lp.user_id=p_user_id
 where m.language_code=v_language_code and m.stage_code=v_stage_code and m.status='available' and cml.is_required=true;
 if not v_has_progress or v_total=0 then
  delete from public.learner_stage_progress where user_id=p_user_id and language_code=v_language_code and stage_code=v_stage_code;
  return;
 end if;
 insert into public.learner_stage_progress(user_id,language_code,stage_code,status,progress_percent,started_at,completed_at,updated_at)
 values(p_user_id,v_language_code,v_stage_code,
 case when v_completed=v_total then 'completed' else 'in_progress' end,
 case when v_total=0 then 0 else round((v_completed::numeric/v_total)*100,2) end,
 coalesce(v_started_at,now()),case when v_completed=v_total then now() else null end,now())
 on conflict(user_id,language_code,stage_code) do update
 set status=excluded.status,progress_percent=excluded.progress_percent,
 started_at=coalesce(public.learner_stage_progress.started_at,excluded.started_at),
 completed_at=case when excluded.status='completed' then coalesce(public.learner_stage_progress.completed_at,excluded.completed_at) else null end,
 updated_at=now();
end; $$;
create or replace function private.sync_learner_stage_progress_from_lesson()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if tg_op='DELETE' then perform private.recalculate_learner_stage_progress(old.user_id,old.lesson_id); return old; end if;
 if tg_op='UPDATE' and (old.user_id is distinct from new.user_id or old.lesson_id is distinct from new.lesson_id) then
  perform private.recalculate_learner_stage_progress(old.user_id,old.lesson_id);
 end if;
 perform private.recalculate_learner_stage_progress(new.user_id,new.lesson_id);
 return new;
end; $$;
revoke all on function private.recalculate_learner_stage_progress(uuid,uuid) from public,anon,authenticated;
revoke all on function private.sync_learner_stage_progress_from_lesson() from public,anon,authenticated;
drop trigger if exists sync_learner_stage_progress on public.lesson_progress;
create trigger sync_learner_stage_progress after insert or update or delete on public.lesson_progress
for each row execute function private.sync_learner_stage_progress_from_lesson();
do $$ declare r record; begin
 for r in select distinct lp.user_id,lp.lesson_id from public.lesson_progress lp
 join public.lessons l on l.id=lp.lesson_id and l.is_published=true
 join public.curriculum_module_lessons cml on cml.lesson_id=l.id and cml.is_required=true
 join public.curriculum_modules m on m.id=cml.module_id and m.status='available'
 join public.curriculum_language_stages s on s.language_code=m.language_code and s.stage_code=m.stage_code and s.status='available'
 loop perform private.recalculate_learner_stage_progress(r.user_id,r.lesson_id); end loop;
end; $$;