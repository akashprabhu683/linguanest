# LinguaNest database schema and configuration

## Hosted database

- **Provider:** Supabase
- **Project:** LinguaNest
- **Project reference:** `kerjjriefofofqtlkfcx`
- **Region:** Mumbai (`ap-south-1`)
- **Database:** PostgreSQL 17 (as recorded in the database foundation verification)

The MEDISLOT Supabase project is a different application. Do not use it for LinguaNest database operations.

## Schema source of truth

Versioned SQL migrations are stored in [`supabase/migrations/`](../supabase/migrations/). They define the physical tables, columns, constraints, indexes, grants, Row Level Security (RLS) policies, database functions/RPCs, and seeded learning content.

The [logical data model](data-model.md) explains the main application entities and how they relate. The SQL migration files remain authoritative for exact column definitions and constraints.

## Main data areas

- **Identity and roles:** Supabase Auth users, learner profiles, and trusted user roles.
- **Language selection:** supported languages and each learner's additional-language enrolment history.
- **Learning content:** categories, lessons, exercises, and curriculum records.
- **Protected answers:** expected exercise answers and explanations stored in the private schema.
- **Learning activity:** lesson progress, exercise attempts, and quiz sessions.
- **Vocabulary:** vocabulary items and per-learner review progress.
- **Progress and gamification:** XP events, goals, daily challenge progress, and language-specific activity.
- **Administration:** learner issue reports and administrative content/learner operations.

## Identity and language rules

- `auth.users` is the Supabase Auth identity source.
- `public.profiles` stores learner profile data.
- `public.user_roles` stores trusted learner/administrator roles.
- `public.languages` contains the supported additional-language catalogue.
- `public.user_languages` stores additional-language enrolment history.
- English is the default course and does not require an additional-language enrolment row.
- A learner can have at most one active additional-language enrolment.
- Switching the active additional language preserves the previous enrolment history.

## Learning and progress records

Language-aware learning tables include `public.lessons`, `public.lesson_exercises`, `public.lesson_progress`, `public.lesson_attempts`, `public.vocabulary_items`, and `public.vocabulary_progress`.

Protected expected answers and explanations are stored in `private.lesson_exercise_answers`, not returned as ordinary learner-facing exercise content. Authenticated database functions validate submissions and record progress/attempts.

## Configuration

The local setup guide documents the required web and API environment variables.

**Frontend**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_API_BASE_URL`

**Backend**
- `PORT`
- `NODE_ENV`
- `WEB_ORIGIN`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Never place Supabase secret/service-role keys in browser-accessible variables or commit environment files. Refer to [setup.md](setup.md) for setup instructions.

## Database security

- RLS is enabled on application tables exposed to the client.
- Learner records are scoped to the authenticated user.
- Protected answer keys remain in the private schema.
- Privileged functions validate the authenticated user and intended role.
- Administrator permissions derive from trusted role records, not user-editable Auth metadata.
- Client applications must not directly write protected completion, attempt, or XP records.
- Secret/service-role keys must remain server-side and must not be committed.

## Migration workflow

A migration committed to Git is not proof that it has been applied to the hosted database. Before applying any database change:

1. Confirm the target project reference is `kerjjriefofofqtlkfcx`.
2. Read and review the complete migration and its dependencies.
3. Check the hosted schema and migration history for an existing application.
4. Apply only the required migration to the intended project.
5. Verify the resulting tables, constraints, grants, RLS policies, and functions.
6. Record the migration version and verification result.

Do not infer the remote target from a local configuration file. Explicitly verify the target project before hosted database operations.

## Hosted database notes

The linked Supabase organization was verified as Free tier on 12 December 2026. Supabase's built-in leaked-password protection is not available on this plan. No paid service or plan upgrade is used.

On 12 December 2026, the `20261211233000_complete_english_curriculum_mapping.sql` migration was applied to the LinguaNest project. Verification confirmed that all 29 published English lessons were mapped to curriculum modules. Check the current hosted migration history before applying any future migration.
