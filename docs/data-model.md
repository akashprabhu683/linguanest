# LinguaNest data model

This document describes the implemented data model at a logical level. The authoritative physical definitions are the SQL files in supabase/migrations/; names and columns should be checked there before writing queries or migrations.

## Identity and language selection

- auth.users: Supabase Auth identity records.
- public.profiles: learner profile information associated with an Auth user.
- public.user_roles: trusted role assignments.
- public.languages: selectable additional-language catalogue.
- public.user_languages: additional-language enrolment history, with at most one active additional language per learner.

English is the default course and is not an additional-language enrolment. Changing the active additional language deactivates the previous enrolment rather than deleting its history.

## Learning content and activity

- public.learning_categories: the six learning categories.
- public.lessons: language-specific published and draft lessons, with category and curriculum relationships.
- public.lesson_exercises: ordered lesson exercises and learner-visible prompts/options/hints.
- private.lesson_exercise_answers: protected expected answers and explanations.
- public.lesson_progress: per-user, per-language lesson completion/progress.
- public.lesson_attempts: validated learner exercise submissions and results.
- public.vocabulary_items: language-specific vocabulary content.
- public.vocabulary_progress: per-user vocabulary review status and counters.

Exercise formats include multiple choice, fill in the blank, listening, matching, and sentence order. Do not expose protected answer records through learner-facing queries.

## Analytics and gamification

- public.gamification_xp_events: append-only XP reward events.
- public.gamification_settings: per-user/per-language daily XP goals.
- public.daily_challenge_progress: daily challenge progress and completion.
- Dashboard, analytics, challenge, and leaderboard results are produced by scoped database functions/RPCs.

XP, streaks, goals, achievements, challenge state, analytics, and progress are scoped to the learner and language. The weekly leaderboard exposes limited weekly XP and anonymized learner labels rather than private profile details.

## Administration

Administrator interfaces manage learner accounts/roles and learning content through role-checked database operations. Admin overview, user directory, learner progress, and course statistics are read through administrator-authorized functions. Public administrator registration is disabled; administrator access is provisioned privately.

## Required invariants

1. English is available as the default course for every learner.
2. A learner has at most one active additional-language enrolment.
3. Language switching preserves prior enrolments and learning history.
4. Progress, attempts, vocabulary review, analytics, and rewards remain isolated by user and language.
5. Correct answers and explanations are not exposed in public exercise rows.
6. Every exposed table has appropriate RLS and least-privilege grants.
7. Administrator privileges derive from trusted role records, not user-editable metadata.
8. Browser clients cannot directly award XP or write protected completion/attempt records.

## Schema change workflow

Use a new reviewed SQL migration for schema/security/data changes. Verify the exact LinguaNest Supabase project before applying it, inspect existing schema/migration history to avoid duplicates, and validate the post-migration grants, RLS, RPC execution privileges, and expected data. See database-foundation.md.

## Visual schema reference

See the [Entity Relationship Diagram](er-diagram.md) for the current table relationships and primary/foreign keys inspected from the hosted Supabase schema. The SQL migrations remain the authoritative source for exact physical definitions.
