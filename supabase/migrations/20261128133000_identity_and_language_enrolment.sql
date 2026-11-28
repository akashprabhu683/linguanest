-- LinguaNest Phase 5: identity and language enrolment foundation
-- PostgreSQL 17 / Supabase Auth
-- English remains the interface default; the catalogue contains the nine selectable
-- additional learning languages.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) between 1 and 80
  )
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('learner', 'admin')),
  assigned_at timestamptz not null default now(),
  assigned_by uuid references auth.users(id) on delete set null,
  primary key (user_id, role)
);

create table public.languages (
  code text primary key,
  name text not null unique,
  native_name text not null,
  is_active boolean not null default true,
  sort_order smallint not null unique,
  created_at timestamptz not null default now(),
  constraint languages_code_format check (code ~ '^[a-z]{2,3}$'),
  constraint languages_sort_order_positive check (sort_order > 0)
);

create table public.user_languages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  language_code text not null references public.languages(code) on update cascade on delete restrict,
  is_active boolean not null default true,
  enrolled_at timestamptz not null default now(),
  deactivated_at timestamptz,
  last_accessed_at timestamptz,
  constraint user_languages_deactivation_consistency check (
    (is_active and deactivated_at is null) or
    (not is_active and deactivated_at is not null)
  )
);

-- A learner can have only one active additional language. Previous enrolments
-- remain available so later phases can retain their learning history.
create unique index user_languages_one_active_per_user
  on public.user_languages(user_id)
  where is_active;

create index user_languages_user_history_idx
  on public.user_languages(user_id, enrolled_at desc);

create index user_roles_role_idx on public.user_roles(role);

insert into public.languages (code, name, native_name, sort_order)
values
  ('fr', 'French', 'Français', 1),
  ('de', 'German', 'Deutsch', 2),
  ('es', 'Spanish', 'Español', 3),
  ('ja', 'Japanese', '日本語', 4),
  ('ko', 'Korean', '한국어', 5),
  ('ta', 'Tamil', 'தமிழ்', 6),
  ('hi', 'Hindi', 'हिन्दी', 7),
  ('zh', 'Chinese', '中文', 8),
  ('ar', 'Arabic', 'العربية', 9);

-- Create a profile and a learner role when Supabase Auth creates an account.
-- User-editable auth metadata is used only for a display name, never authorization.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), '')
  );

  insert into public.user_roles (user_id, role)
  values (new.id, 'learner');

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.languages enable row level security;
alter table public.user_languages enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "user_roles_select_own"
  on public.user_roles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "languages_read_active"
  on public.languages for select
  to anon, authenticated
  using (is_active = true);

create policy "user_languages_select_own"
  on public.user_languages for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_languages_insert_own"
  on public.user_languages for insert
  to authenticated
  with check ((select auth.uid()) = user_id and is_active = true);

create policy "user_languages_update_own"
  on public.user_languages for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Explicit Data API grants: grants control object access; RLS controls row access.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.languages to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update on public.user_languages to authenticated;

grant all on public.profiles, public.user_roles, public.languages, public.user_languages to service_role;
