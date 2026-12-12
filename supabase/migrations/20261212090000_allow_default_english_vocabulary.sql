-- Phase 4: English is the implicit default course and must not require a
-- user_languages enrolment row for vocabulary reading or review.
drop policy if exists "Learners read published vocabulary in their active language"
on public.vocabulary_items;

create policy "Learners read published vocabulary in their learning languages"
on public.vocabulary_items for select to authenticated
using (
  is_published = true
  and (
    language_code = 'en'
    or exists (
      select 1
      from public.user_languages ul
      where ul.user_id = (select auth.uid())
        and ul.language_code = vocabulary_items.language_code
        and ul.is_active = true
    )
  )
);

create or replace function public.review_vocabulary_item(
  p_vocabulary_item_id uuid,
  p_mark_known boolean
)
returns public.vocabulary_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_language_code text;
  v_progress public.vocabulary_progress;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select vi.language_code
  into v_language_code
  from public.vocabulary_items vi
  where vi.id = p_vocabulary_item_id
    and vi.is_published = true;

  if not found then
    raise exception 'Vocabulary item is unavailable' using errcode = '22023';
  end if;

  -- English is available to every authenticated learner by default.
  -- Other languages require the learner's active additional-language enrolment.
  if v_language_code <> 'en' and not exists (
    select 1
    from public.user_languages ul
    where ul.user_id = v_user_id
      and ul.language_code = v_language_code
      and ul.is_active = true
  ) then
    raise exception 'Select this vocabulary language before reviewing' using errcode = '42501';
  end if;

  insert into public.vocabulary_progress (
    user_id,
    vocabulary_item_id,
    status,
    review_count,
    known_count,
    last_reviewed_at,
    updated_at
  )
  values (
    v_user_id,
    p_vocabulary_item_id,
    case when p_mark_known then 'known' else 'learning' end,
    1,
    case when p_mark_known then 1 else 0 end,
    now(),
    now()
  )
  on conflict (user_id, vocabulary_item_id) do update
  set
    status = case when p_mark_known then 'known' else 'learning' end,
    review_count = public.vocabulary_progress.review_count + 1,
    known_count = public.vocabulary_progress.known_count
      + case when p_mark_known then 1 else 0 end,
    last_reviewed_at = now(),
    updated_at = now()
  returning * into v_progress;

  return v_progress;
end;
$$;

revoke all on function public.review_vocabulary_item(uuid, boolean)
from public, anon, authenticated;
grant execute on function public.review_vocabulary_item(uuid, boolean)
to authenticated;
