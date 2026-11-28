-- Allow learners to choose a bounded daily XP target for their active language.
create or replace function public.update_daily_learning_goal(
  p_language_code text,
  p_goal_xp integer
) returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if p_goal_xp is null or p_goal_xp < 10 or p_goal_xp > 200 or mod(p_goal_xp,10) <> 0 then
    raise exception 'Choose a daily goal between 10 and 200 XP in steps of 10.' using errcode='22023';
  end if;
  if not exists (
    select 1 from public.user_languages ul
    where ul.user_id=v_user_id and ul.language_code=p_language_code and ul.is_active=true
  ) then
    raise exception 'Select this language before changing its daily goal.' using errcode='42501';
  end if;
  insert into public.gamification_settings(user_id,language_code,daily_goal_xp,updated_at)
  values(v_user_id,p_language_code,p_goal_xp,now())
  on conflict(user_id,language_code) do update
    set daily_goal_xp=excluded.daily_goal_xp, updated_at=now();
  return p_goal_xp;
end;
$$;
revoke all on function public.update_daily_learning_goal(text,integer) from public,anon,authenticated;
grant execute on function public.update_daily_learning_goal(text,integer) to authenticated;
