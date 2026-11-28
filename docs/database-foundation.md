# Database foundation — Phase 5

Project: LinguaNest  
Supabase project ref: `kerjjriefofofqtlkfcx`  
Region: Mumbai (`ap-south-1`)  
PostgreSQL: 17

## Applied migrations

1. `20261128133000_identity_and_language_enrolment.sql`
   - `profiles`: one profile per Supabase Auth user.
   - `user_roles`: trusted role assignments; clients can read their own roles but cannot assign or edit roles.
   - `languages`: catalogue of the nine selectable additional languages.
   - `user_languages`: learner enrolment history with at most one active language per user.
   - Auth trigger creates a profile and the default `learner` role for new users.
   - RLS enabled on all four public tables.

2. `20261128134000_lock_down_default_data_api_grants.sql`
   - Removes broad default table privileges from `anon` and `authenticated`.
   - Grants only the table operations required by the current client flows.
   - Revokes default privileges for future public-schema tables, sequences, and functions so new objects are not exposed accidentally.

3. `20261128135000_add_atomic_language_switch.sql`
   - Adds `switch_learning_language(text)`, an authenticated RPC that switches enrolment in one transaction.
   - The RPC validates that the requested language is active, deactivates the previous enrolment, and inserts the new enrolment while retaining history.
   - The function uses a fixed empty `search_path`, checks `auth.uid()`, and has EXECUTE revoked from `PUBLIC` and `anon`; only `authenticated` can call it.

## Language rules

English is the default interface language and is not an enrolment row. Each learner can have one active additional learning language selected from French, German, Spanish, Japanese, Korean, Tamil, Hindi, Chinese, and Arabic.

A partial unique index on `user_languages(user_id) where is_active` enforces the one-active-language rule at database level. The language-switch RPC changes the active row atomically; prior enrolment rows are retained for future per-language progress history.

## Security model

- RLS is enabled on every table in the public schema created by this phase.
- Learners can read and update only their own profile.
- Learners can read only their own role assignments. Role mutation is not granted to browser roles.
- Active language catalogue entries are readable without sign-in.
- Learners can read and manage only their own language enrolments.
- Role assignments are created by a database trigger on Auth user creation. The trigger function lives in the non-exposed `private` schema, uses an empty `search_path`, and is not executable by browser roles.
- The language-switch RPC is SECURITY DEFINER solely to perform the multi-row transaction despite restrictive table policies; it derives the target user exclusively from `auth.uid()`, validates input against the active catalogue, uses a fixed search path, and is executable only by authenticated users.
- The frontend must use a Supabase publishable key only. Never expose a secret or service-role key.

## Verification performed

- Four public tables present.
- RLS enabled on all four tables.
- Nine active language catalogue entries seeded.
- Seven RLS policies present.
- One-active-language partial unique index present.
- Auth user creation trigger and private trigger function present.
- Data API grants inspected after hardening: only the intended table/operation grants remain for `anon` and `authenticated`.
- Supabase security advisor returned no findings after the grant-hardening migration.

## Next work

Connect the React onboarding flow and Express API to authenticated Supabase users, then test sign-up, sign-in, profile creation, language selection, and language switching with a real test account. Add learning content/progress tables in separate reviewed migrations.
