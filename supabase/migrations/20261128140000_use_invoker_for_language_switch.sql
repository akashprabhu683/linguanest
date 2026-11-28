-- The enrolment RLS policies already authorize users to modify only their own rows.
-- SECURITY INVOKER is therefore sufficient and avoids a privileged RPC endpoint.
create or replace function public.switch_learning_language(p_language_code text)
returns setof public.user_languages
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_enrolment public.user_languages;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.languages l
    where l.code = p_language_code and l.is_active = true
  ) then
    raise exception 'Language is unavailable' using errcode = '22023';
  end if;

  select * into v_enrolment
  from public.user_languages ul
  where ul.user_id = v_user_id and ul.is_active = true
  for update;

  if found and v_enrolment.language_code = p_language_code then
    return next v_enrolment;
    return;
  end if;

  update public.user_languages
  set is_active = false, deactivated_at = now()
  where user_id = v_user_id and is_active = true;

  insert into public.user_languages (user_id, language_code)
  values (v_user_id, p_language_code)
  returning * into v_enrolment;

  return next v_enrolment;
end;
$$;

revoke all on function public.switch_learning_language(text) from public, anon, authenticated;
grant execute on function public.switch_learning_language(text) to authenticated;