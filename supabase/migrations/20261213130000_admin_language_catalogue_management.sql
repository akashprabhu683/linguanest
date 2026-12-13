create or replace function public.admin_list_language_catalogue()
returns table (
  code text,
  name text,
  native_name text,
  is_active boolean,
  sort_order smallint,
  active_learners bigint,
  published_lessons bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'admin'
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  return query
  select
    l.code,
    l.name,
    l.native_name,
    l.is_active,
    l.sort_order,
    (select count(*)::bigint
       from public.user_languages ul
      where ul.language_code = l.code
        and ul.is_active = true),
    (select count(*)::bigint
       from public.lessons lesson
      where lesson.language_code = l.code
        and lesson.is_published = true)
  from public.languages l
  order by l.sort_order, l.code;
end;
$$;

create or replace function public.admin_update_language_catalogue(
  p_language_code text,
  p_name text,
  p_native_name text,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_active_learners bigint;
begin
  if auth.uid() is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'admin'
  ) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_language_code is null or p_language_code not in ('en','fr','de','es','ja','ko','ta','hi','zh','ar') then
    raise exception 'Unsupported language code.' using errcode = '22023';
  end if;

  if p_name is null or length(btrim(p_name)) = 0 or length(btrim(p_name)) > 60
    or p_native_name is null or length(btrim(p_native_name)) = 0 or length(btrim(p_native_name)) > 80
    or p_is_active is null then
    raise exception 'Enter valid language names and availability.' using errcode = '22023';
  end if;

  if p_language_code = 'en' and not p_is_active then
    raise exception 'English must remain active.' using errcode = '22023';
  end if;

  if not exists (select 1 from public.languages l where l.code = p_language_code) then
    raise exception 'Language not found.' using errcode = '22023';
  end if;

  if not p_is_active then
    select count(*) into v_active_learners
    from public.user_languages ul
    where ul.language_code = p_language_code
      and ul.is_active = true;

    if v_active_learners > 0 then
      raise exception 'Language has active learner enrolments.' using errcode = '22023';
    end if;
  end if;

  update public.languages
  set name = btrim(p_name),
      native_name = btrim(p_native_name),
      is_active = p_is_active
  where code = p_language_code;
end;
$$;

revoke all on function public.admin_list_language_catalogue() from public, anon;
revoke all on function public.admin_update_language_catalogue(text, text, text, boolean) from public, anon;
grant execute on function public.admin_list_language_catalogue() to authenticated;
grant execute on function public.admin_update_language_catalogue(text, text, text, boolean) to authenticated;
