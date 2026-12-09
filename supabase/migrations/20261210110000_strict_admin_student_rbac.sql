-- Strict LinguaNest RBAC: one role per account and a database-owned admin allowlist.
-- The allowlist is private and cannot be edited by browser roles.

create table if not exists private.admin_email_allowlist (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint admin_email_allowlist_normalized check (email = lower(btrim(email)))
);

revoke all on private.admin_email_allowlist from public, anon, authenticated;

insert into private.admin_email_allowlist (email)
values ('akashprabhu0302@gmail.com')
on conflict (email) do nothing;

alter table public.profiles
  add column if not exists age smallint,
  add column if not exists mobile_number text;

alter table public.profiles
  add constraint profiles_age_range
    check (age is null or age between 5 and 120),
  add constraint profiles_mobile_e164
    check (mobile_number is null or mobile_number ~ '^[+][1-9][0-9]{7,14}$');

-- Reconcile existing rows against the database-owned allowlist before enforcing
-- exactly one role per account. Keep one row per user, then make its role authoritative.
delete from public.user_roles older
using public.user_roles newer
where older.user_id = newer.user_id
  and older.ctid < newer.ctid;

update public.user_roles ur
set role = case
  when exists (
    select 1
    from auth.users u
    join private.admin_email_allowlist a
      on a.email = lower(btrim(coalesce(u.email, '')))
    where u.id = ur.user_id
  ) then 'admin'
  else 'learner'
end;

insert into public.user_roles (user_id, role)
select
  u.id,
  case
    when exists (
      select 1 from private.admin_email_allowlist a
      where a.email = lower(btrim(coalesce(u.email, '')))
    ) then 'admin'
    else 'learner'
  end
from auth.users u
where not exists (
  select 1 from public.user_roles ur where ur.user_id = u.id
);

create unique index if not exists user_roles_one_role_per_user
  on public.user_roles (user_id);

-- New accounts receive exactly one role. Only an exact allowlisted email can
-- receive admin; client-supplied user metadata never influences authorization.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(new.email, '')));
  v_age smallint;
  v_mobile text;
begin
  if coalesce(new.raw_user_meta_data ->> 'age', '') ~ '^[0-9]{1,3}$' then
    v_age := (new.raw_user_meta_data ->> 'age')::smallint;
  end if;

  v_mobile := nullif(btrim(new.raw_user_meta_data ->> 'mobile_number'), '');
  if v_mobile !~ '^[+][1-9][0-9]{7,14}$' then
    v_mobile := null;
  end if;

  insert into public.profiles (id, display_name, age, mobile_number)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    case when v_age between 5 and 120 then v_age else null end,
    v_mobile
  );

  insert into public.user_roles (user_id, role)
  values (
    new.id,
    case
      when exists (
        select 1 from private.admin_email_allowlist a where a.email = v_email
      ) then 'admin'
      else 'learner'
    end
  );

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

comment on table private.admin_email_allowlist is
  'Private allowlist of email addresses permitted to receive the LinguaNest admin role. Never expose to browser roles.';
comment on column public.profiles.age is 'Learner/admin age supplied during account registration or profile setup.';
comment on column public.profiles.mobile_number is 'Contact mobile number in E.164 format.';

-- Keep the allowlist authoritative if an administrator changes their Auth email.
create or replace function private.sync_admin_role_with_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_allowlisted boolean;
begin
  select exists (
    select 1 from private.admin_email_allowlist a
    where a.email = lower(btrim(coalesce(new.email, '')))
  ) into v_is_allowlisted;

  if v_is_allowlisted then
    delete from public.user_roles where user_id = new.id and role = 'learner';
    insert into public.user_roles (user_id, role)
    values (new.id, 'admin')
    on conflict (user_id) do update set role = excluded.role;
  else
    delete from public.user_roles where user_id = new.id and role = 'admin';
    insert into public.user_roles (user_id, role)
    values (new.id, 'learner')
    on conflict (user_id) do update set role = excluded.role;
  end if;

  return new;
end;
$$;

revoke all on function private.sync_admin_role_with_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.sync_admin_role_with_email();
