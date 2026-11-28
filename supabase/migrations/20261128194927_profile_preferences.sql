-- LinguaNest Phase 17: profile and learning preferences
-- Reuse the existing owner-protected profiles table.

alter table public.profiles
  add column if not exists preferred_level text not null default 'beginner',
  add column if not exists autoplay_pronunciation boolean not null default false;

alter table public.profiles
  add constraint profiles_preferred_level_valid
  check (
    preferred_level in (
      'beginner',
      'elementary',
      'intermediate',
      'advanced'
    )
  );

comment on column public.profiles.preferred_level is
  'Learner preferred lesson difficulty; does not change existing lesson progress.';

comment on column public.profiles.autoplay_pronunciation is
  'Whether pronunciation should play automatically when supported.';
