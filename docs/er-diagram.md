# LinguaNest — Entity Relationship Diagram

## Source and scope

This diagram reflects the foreign-key metadata returned by the live LinguaNest Supabase project on **14 December 2026**. It documents the implemented relational structure, including the Supabase-managed `auth.users` identity table and the application's `public` and `private` schemas.

The diagram focuses on primary keys, foreign keys, and the main domain attributes. It is not a replacement for the physical SQL definitions in [`supabase/migrations/`](../supabase/migrations/) or the explanatory [logical data model](data-model.md).

## ER diagram

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }

    PROFILES {
        uuid id PK,FK
        text display_name
        text preferred_level
        boolean autoplay_pronunciation
        smallint age
        text mobile_number
    }

    USER_ROLES {
        uuid user_id PK,FK
        text role PK
        uuid assigned_by FK
        timestamptz assigned_at
    }

    LANGUAGES {
        text code PK
        text name
        text native_name
        boolean is_active
    }

    USER_LANGUAGES {
        uuid id PK
        uuid user_id FK
        text language_code FK
        boolean is_active
        timestamptz enrolled_at
        timestamptz deactivated_at
    }

    LEARNING_CATEGORIES {
        text code PK
        text name
        smallint sort_order
    }

    LESSONS {
        uuid id PK
        text language_code FK
        text category_code FK
        text slug
        text level
        text title
        boolean is_published
    }

    LESSON_EXERCISES {
        uuid id PK
        uuid lesson_id FK
        text exercise_type
        text prompt
        smallint position
    }

    LESSON_EXERCISE_ANSWERS {
        uuid exercise_id PK,FK
        jsonb expected_answer
        text explanation
    }

    LESSON_PROGRESS {
        uuid user_id PK,FK
        uuid lesson_id PK,FK
        text status
        integer attempt_count
        uuid active_quiz_session_id FK
    }

    QUIZ_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid lesson_id FK
        text language_code FK
        integer score_percent
        text status
    }

    LESSON_ATTEMPTS {
        uuid id PK
        uuid user_id FK
        uuid exercise_id FK
        uuid quiz_session_id FK
        jsonb submitted_answer
        boolean is_correct
    }

    VOCABULARY_ITEMS {
        uuid id PK
        text language_code FK
        text category_code FK
        text term
        text translation
        boolean is_published
    }

    VOCABULARY_PROGRESS {
        uuid user_id PK,FK
        uuid vocabulary_item_id PK,FK
        text status
        integer review_count
    }

    GAMIFICATION_SETTINGS {
        uuid user_id PK,FK
        text language_code PK,FK
        integer daily_xp_goal
    }

    GAMIFICATION_XP_EVENTS {
        uuid id PK
        uuid user_id FK
        text language_code FK
        text event_type
        integer xp_amount
    }

    DAILY_CHALLENGE_PROGRESS {
        uuid id PK
        uuid user_id FK
        text language_code FK
        date challenge_date
        text challenge_code
        integer progress
    }

    CURRICULUM_STAGES {
        text stage_code PK
        text prerequisite_stage_code FK
        text title
        text proficiency_band
    }

    CURRICULUM_LANGUAGE_PROFILES {
        text language_code PK,FK
        text writing_system
        text reading_direction
    }

    CURRICULUM_LANGUAGE_STAGES {
        text language_code PK,FK
        text stage_code PK,FK
        text display_title
        text status
    }

    CURRICULUM_MODULES {
        uuid id PK
        text language_code FK
        text stage_code FK
        text module_code
        text title
    }

    CURRICULUM_MODULE_LESSONS {
        uuid module_id PK,FK
        uuid lesson_id PK,FK
        smallint sort_order
    }

    LEARNER_STAGE_PROGRESS {
        uuid user_id PK,FK
        text language_code PK
        text stage_code PK
        text status
        numeric progress_percent
    }

    LESSON_ISSUE_REPORTS {
        uuid id PK
        uuid user_id FK
        uuid lesson_id FK
        text language_code FK
        text issue_type
        text status
    }

    ADMIN_EMAIL_ALLOWLIST {
        text email PK
        timestamptz created_at
    }

    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ USER_ROLES : receives
    AUTH_USERS o|--o{ USER_ROLES : assigns
    AUTH_USERS ||--o{ USER_LANGUAGES : enrolls
    LANGUAGES ||--o{ USER_LANGUAGES : selected_in

    LANGUAGES ||--o{ LESSONS : contains
    LEARNING_CATEGORIES ||--o{ LESSONS : classifies
    LESSONS ||--o{ LESSON_EXERCISES : contains
    LESSON_EXERCISES ||--o| LESSON_EXERCISE_ANSWERS : has_private_answer

    AUTH_USERS ||--o{ LESSON_PROGRESS : records
    LESSONS ||--o{ LESSON_PROGRESS : tracks
    QUIZ_SESSIONS o|--o{ LESSON_PROGRESS : active_session_for
    AUTH_USERS ||--o{ QUIZ_SESSIONS : starts
    LESSONS ||--o{ QUIZ_SESSIONS : assessed_in
    LANGUAGES ||--o{ QUIZ_SESSIONS : scoped_to
    AUTH_USERS ||--o{ LESSON_ATTEMPTS : submits
    LESSON_EXERCISES ||--o{ LESSON_ATTEMPTS : receives
    QUIZ_SESSIONS ||--o{ LESSON_ATTEMPTS : groups

    LANGUAGES ||--o{ VOCABULARY_ITEMS : contains
    LEARNING_CATEGORIES ||--o{ VOCABULARY_ITEMS : classifies
    VOCABULARY_ITEMS ||--o{ VOCABULARY_PROGRESS : reviewed_as
    AUTH_USERS ||--o{ VOCABULARY_PROGRESS : owns

    AUTH_USERS ||--o{ GAMIFICATION_SETTINGS : configures
    LANGUAGES ||--o{ GAMIFICATION_SETTINGS : scopes
    AUTH_USERS ||--o{ GAMIFICATION_XP_EVENTS : earns
    LANGUAGES ||--o{ GAMIFICATION_XP_EVENTS : scopes
    AUTH_USERS ||--o{ DAILY_CHALLENGE_PROGRESS : completes
    LANGUAGES ||--o{ DAILY_CHALLENGE_PROGRESS : scopes

    CURRICULUM_STAGES o|--o{ CURRICULUM_STAGES : prerequisite
    LANGUAGES ||--o| CURRICULUM_LANGUAGE_PROFILES : configures
    CURRICULUM_LANGUAGE_PROFILES ||--o{ CURRICULUM_LANGUAGE_STAGES : defines
    CURRICULUM_STAGES ||--o{ CURRICULUM_LANGUAGE_STAGES : adapted_as
    CURRICULUM_LANGUAGE_STAGES ||--o{ CURRICULUM_MODULES : groups
    CURRICULUM_MODULES ||--o{ CURRICULUM_MODULE_LESSONS : includes
    LESSONS ||--o| CURRICULUM_MODULE_LESSONS : mapped_once
    AUTH_USERS ||--o{ LEARNER_STAGE_PROGRESS : makes
    CURRICULUM_LANGUAGE_STAGES ||--o{ LEARNER_STAGE_PROGRESS : tracks

    AUTH_USERS ||--o{ LESSON_ISSUE_REPORTS : submits
    LESSONS o|--o{ LESSON_ISSUE_REPORTS : concerns
    LANGUAGES ||--o{ LESSON_ISSUE_REPORTS : scopes
```

## Relationship notes

- **Identity and roles:** `auth.users` is managed by Supabase Auth. A profile is linked to the same user UUID. Role assignments are stored separately in `public.user_roles`; `assigned_by` also references an Auth user.
- **Language enrolment:** English is the default course and is not stored as an additional-language enrolment. `public.user_languages` stores the learner's additional-language enrolment history; the application permits at most one active additional-language enrolment per learner.
- **Lessons and answers:** A lesson contains ordered exercises. Learner-visible exercise prompts/options are in `public.lesson_exercises`; expected answers and explanations are stored separately in `private.lesson_exercise_answers`.
- **Progress and assessments:** Lesson progress is keyed by learner and lesson. Quiz sessions belong to a learner, lesson, and language. Attempts reference the learner, exercise, and optionally the quiz session.
- **Vocabulary:** Vocabulary content is language/category scoped. Review state is stored separately per learner and vocabulary item.
- **Gamification:** XP events, daily goals, and daily challenge progress are scoped to both learner and language.
- **Curriculum:** Shared curriculum stages are adapted to each language through language profiles and language-stage rows. Modules belong to a language-stage pair and connect lessons through the module-lesson junction table.
- **Issue reporting:** Reports belong to the submitting learner and language; the lesson reference is optional so a report can retain its submitted title/context if the lesson is no longer available.
- **Admin allowlist:** `private.admin_email_allowlist` is a private administrative support table and has no foreign-key relationship to learner records.

## Security and interpretation

All listed `public` tables and `private.lesson_exercise_answers` had Row Level Security enabled when inspected. Supabase's database advisor separately flagged `private.admin_email_allowlist` because RLS is disabled. A read-only privilege inspection on 14 December 2026 found that neither `anon` nor `authenticated` has `USAGE` on the `private` schema or `SELECT`/`INSERT` privileges on that table. It was therefore not exposed to those client roles through the inspected grants. RLS remains a possible defense-in-depth hardening item; no database change was made as part of this documentation work.

The diagram shows declared foreign keys, not every business rule. Rules such as the single active additional language, ownership isolation, quiz scoring, and administrator authorization are also enforced through constraints, RLS policies, RPCs, and application logic.
