# LinguaNest database and migrations

## Hosted project

- Supabase project: LinguaNest
- Project reference: kerjjriefofofqtlkfcx
- Region: Mumbai (ap-south-1)
- PostgreSQL: 17 (as recorded in the database foundation verification)

The MEDISLOT Supabase project is a different application and must never be used for LinguaNest migrations.

## Migration source of truth

Versioned SQL migrations live in supabase/migrations/. They define the physical schema, grants, RLS policies, private functions, RPCs, indexes, and seeded curriculum content.

A migration committed to Git is not automatically applied to the hosted database. Before applying a migration:

1. Confirm the target project reference is kerjjriefofofqtlkfcx.
2. Read and review the complete migration and any dependent migrations.
3. Check whether the change is already present in the hosted schema and migration history.
4. Apply only the required migration to the intended project.
5. Verify the resulting objects, grants, RLS policies, function privileges, and data invariants.
6. Notify/reload the PostgREST schema cache when an API-visible function or schema change requires it.
7. Record the migration name/version and verification outcome in the relevant documentation or delivery record.

Do not use the presence or absence of a local config file as proof of the linked remote project. Explicitly select and verify the remote target for hosted database operations.

## Schema reference

- [Logical data model](data-model.md)
- [Entity Relationship Diagram](er-diagram.md)
- [Versioned SQL migrations](../supabase/migrations/)

The ER diagram records the primary-key and foreign-key relationships inspected from the hosted schema. The migration files remain authoritative for exact physical definitions.

## Identity and language rules

- auth.users is the Supabase Auth identity source.
- public.profiles stores learner profile data.
- public.user_roles stores trusted learner/administrator roles.
- public.languages contains the selectable additional-language catalogue.
- public.user_languages stores additional-language enrolment history.
- English is the implicit default course and does not require an active additional-language row.
- Each learner may have at most one active additional-language enrolment.
- Language switching is transactional and retains previous enrolment history.

## Learning and progress records

The implementation uses language-aware learning tables including public.lessons, public.lesson_exercises, public.lesson_progress, public.lesson_attempts, public.vocabulary_items, and public.vocabulary_progress.

Protected exercise answers and explanations are stored in private.lesson_exercise_answers, not returned as ordinary published exercise content. Authenticated RPCs validate answers and write progress/attempt records.

## Analytics and gamification records

- public.gamification_xp_events is the append-only reward ledger.
- public.gamification_settings stores per-language daily XP goals.
- public.daily_challenge_progress stores challenge progress.
- Analytics and gamification RPCs calculate values from persisted learner records and the selected language.

Reward uniqueness is enforced by database constraints/indexes and protected functions; the browser cannot directly write XP rewards.

## Security requirements

- Enable RLS on exposed learner/content tables.
- Grant only the table operations required by each client flow.
- Revoke default broad grants for future public objects.
- Keep protected answer keys in the private schema.
- Use fixed/empty search paths for privileged functions and explicitly validate auth.uid().
- Grant sensitive RPC execution only to the intended role; anonymous access must be denied.
- Admin operations must verify the trusted role table, not client-provided role claims.
- Never place Supabase secret/service-role keys in browser configuration.

## Supabase Auth plan constraints

The linked Supabase organization was verified on 2026-12-12 as `tier_free`. Supabase's built-in leaked-password protection (Have I Been Pwned password screening) is documented as available on Pro plan and above. It is currently disabled and cannot be enabled on this Free plan. Do not upgrade the organization or add a paid password-screening provider: the project requirement excludes paid services. The registration and password-reset UI enforce an eight-character minimum. The user reported that the hosted Auth minimum-password setting, Site URL, and redirect allowlist were configured; these dashboard settings were not independently rechecked during the 14 December documentation update. This limitation does not imply that existing passwords have been screened.

## SECURITY DEFINER advisor findings

The 2026-12-12 Supabase security advisor reported 12 `SECURITY DEFINER` functions because authenticated users are allowed to call these exposed RPCs. A read-only audit of all 12 found: `search_path` is explicitly empty; each function checks `auth.uid()`; `anon` cannot execute any of them; and the six `admin_*` functions additionally check the trusted `user_roles` table for the administrator role. These advisor warnings are therefore expected for the current RPC design, not evidence of anonymous access. Keep the authorization and function-hardening checks in place when changing these functions.

## Verification notes

The project has received phase-specific schema, RPC, RLS, and migration verification throughout implementation. On 2026-12-12, the previously unapplied `20261211233000_complete_english_curriculum_mapping.sql` migration was applied to `kerjjriefofofqtlkfcx` as `complete_english_curriculum_mapping`. Verification confirmed all 29 published English lessons across vocabulary, grammar, sentence formation, reading comprehension, everyday conversations, and pronunciation are mapped to curriculum modules, with zero published lessons in those categories left unmapped. The remote migration history records the migration. Individual migration application status must still be checked against the live project's migration history and current schema before making further changes.
