# LinguaNest data model (design baseline)

This is the logical model for implementation. It is not yet deployed to Supabase. Physical SQL migrations will be created and reviewed separately before application.

## Identity and language selection
- `profiles`: one profile per `auth.users` record.
- `user_roles`: trusted role assignments (student/admin); never infer admin rights from user-editable auth metadata.
- `languages`: supported language catalogue. English is the interface/default language, not an additional selectable target.
- `user_languages`: learner's language enrolments, with one active additional learning language at a time. Deactivation preserves historical progress.

## Learning content
- `courses`: language-specific course catalogue and level.
- `course_units`: ordered course sections.
- `lessons`: lesson metadata and ordering.
- `lesson_contents`: structured lesson blocks for vocabulary, grammar, sentence formation, pronunciation, reading, and conversations.
- `vocabulary`: target-language terms, translations, transliterations/pronunciation hints, and examples.
- `saved_vocabulary`: learner-owned saved words.
- `content_assets`: optional audio/image references.
- `exercises`: lesson practice activities.

## Quizzes
- `quizzes`, `quiz_questions`, `quiz_options`: quiz structure and question choices.
- `quiz_answer_keys`: private answer data; never expose answer keys to student-facing queries.
- `quiz_attempts`, `quiz_answers`: learner submissions and results.

## Progress and engagement
- `lesson_progress`: per-user lesson completion and scores.
- `language_progress`: aggregated per-user/per-language progress.
- `daily_activity`: learning activity by date.
- `learning_goals`, `user_preferences`, `user_streaks`: learner settings and streak state.
- `xp_transactions`, `achievements`, `user_achievements`, `daily_challenges`, `challenge_progress`: gamification records.

## Administration
- `admin_audit_logs`: auditable records of privileged content and account-management actions.

## Required invariants
1. English is always the application interface language.
2. A user can have at most one active additional target language.
3. Progress is scoped by both user and language.
4. Changing the active target language must not delete previous enrolments, attempts, or progress.
5. Quiz answer keys must not be readable by ordinary learners.
6. Every table in an exposed schema must have RLS enabled and least-privilege grants/policies.
7. Admin policies must check trusted role records, not user-editable metadata.

## Implementation sequence
1. Identity, roles, languages, enrolments, profiles.
2. Course, unit, lesson, content, vocabulary.
3. Quiz definitions, private answer keys, attempts and answers.
4. Progress and activity.
5. Gamification and audit trail.

## Out of scope for the first working release
- Public social profiles and chat.
- Payments/subscriptions.
- AI tutor or paid speech-recognition services.
- Complex leaderboard infrastructure (can be a carefully scoped query/view later).
