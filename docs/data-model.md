# LinguaNest logical data model

This document summarizes the main application entities and their relationships. The authoritative physical definitions are the SQL files in [`supabase/migrations/`](../supabase/migrations/). Refer to those files for exact column types, constraints, indexes, and policies.

## Identity and language selection

- `auth.users`: Supabase Auth identity records.
- `public.profiles`: learner profile information associated with an Auth user.
- `public.user_roles`: trusted learner and administrator role assignments.
- `public.languages`: supported additional-language catalogue.
- `public.user_languages`: additional-language enrolment history associated with a learner and language.

English is the default course and is not stored as an additional-language enrolment. A learner can have at most one active additional-language enrolment. Switching languages preserves earlier enrolment history.

## Learning content

- `public.learning_categories`: the six learning categories.
- `public.lessons`: language-specific lessons associated with learning categories and curriculum records.
- `public.lesson_exercises`: ordered learner-facing exercise prompts, options, and hints.
- `private.lesson_exercise_answers`: protected expected answers and explanations.
- Curriculum tables describe language stages, modules, and lesson-to-module mapping.

## Learning activity and vocabulary

- `public.lesson_progress`: per-learner and per-language lesson progress.
- `public.lesson_attempts`: validated exercise submissions and results.
- `public.quiz_sessions`: persistent quiz attempts and scores.
- `public.vocabulary_items`: language-specific vocabulary content.
- `public.vocabulary_progress`: per-learner vocabulary review state and counters.

## Progress and gamification

- `public.gamification_xp_events`: persisted XP reward events.
- `public.gamification_settings`: per-user, per-language daily XP goals.
- `public.daily_challenge_progress`: daily challenge progress and completion.
- Database functions/RPCs provide dashboard, analytics, challenge, and leaderboard results.

Progress, attempts, vocabulary review, analytics, and rewards are scoped to the learner and language.

## Administration

Administrator features use trusted role records and role-checked database operations. Administrative data includes lesson/content management and learner issue reports. Public administrator registration is disabled; administrator access is provisioned privately.

## Important data rules

1. English is the default course for every learner.
2. A learner has at most one active additional-language enrolment.
3. Language switching preserves earlier enrolments and learning history.
4. Learning activity and rewards remain isolated by learner and language.
5. Correct answers and explanations are not exposed in learner-facing exercise rows.
6. Exposed tables use appropriate RLS and least-privilege grants.
7. Administrator permissions derive from trusted role records.
8. Browser clients cannot directly award XP or write protected completion/attempt records.

For configuration and migration instructions, see [database-foundation.md](database-foundation.md) and [setup.md](setup.md).
