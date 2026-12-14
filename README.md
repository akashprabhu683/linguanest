# LinguaNest

**Learn. Practice. Communicate.**

LinguaNest is a multilingual language-learning platform built as a full-stack web application. It provides structured courses, interactive exercises, vocabulary practice, pronunciation support, language-specific progress insights, gamification, and administrator tools.

## Technology stack

- Frontend: React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router
- Backend: Node.js 22, Express 5, TypeScript
- Database and authentication: Supabase PostgreSQL and Supabase Auth
- Validation and HTTP security: Zod, Helmet, CORS
- Icons: Phosphor Icons
- Speech: Browser Web Speech API
- Testing: Playwright, offline QA, TypeScript checks, production builds
- CI: GitHub Actions

## Languages and course structure

English is the permanent default course. Each learner can also select one additional language: French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, or Modern Standard Arabic.

The nine additional-language courses use six curriculum stages: Foundations (Pre-A1), Words & Vocabulary (A1), Grammar & Sentences (A1–A2), Reading & Writing (A2–B1), Communication (B1–B2), and Fluency & Mastery (B2–C1+).

English uses its dedicated Learning Hub. Course progress, analytics, vocabulary review, XP, goals, and learning activity are scoped by language; switching courses does not combine their histories.

## Learner features

- Email/password registration, sign-in, sign-out, session restoration, and password recovery.
- Learner profile, account preferences, and additional-language selection.
- Six learning categories: vocabulary, grammar, sentence formation, pronunciation, reading comprehension, and everyday conversations.
- Five exercise formats: multiple choice, fill in the blank, listening, matching, and sentence order. English matching and sentence-order practice is distributed across multiple vocabulary, grammar, conversation, and sentence-formation lessons.
- Hints, answer feedback, retries, and persistent lesson completion.
- Advanced bilingual examples pair the existing target-language phrase with its English translation; pronunciation playback reads only the target phrase.
- Server-scored quiz sessions with first-attempt accuracy, eventual completion, answer history, attempts, and recent results.
- Vocabulary search and filters, flashcards, pronunciation playback, and review tracking.
- Per-language progress analytics, category accuracy, daily/weekly activity, and a 26-week activity calendar.
- Daily goals, challenges, XP, levels, achievements, streaks, and a weekly language-specific leaderboard.
- Lesson issue reporting and a learner feedback center.

## Administrator features

- Admin overview with content and learner activity statistics.
- Searchable user directory and learner progress views, with secure learner-account suspension and restoration. Administrator accounts are protected; permanent account deletion is intentionally unavailable to preserve learner history.
- Course/curriculum performance summaries and a guarded language catalogue for editing display/native names and enrolment availability. Adding or deleting language codes remains unavailable because each supported language is tied to maintained speech, flag, and curriculum assets.
- Lesson creation/editing, exercise authoring, draft/publish controls, lesson preview, and guarded deletion of lessons with no learner history or curriculum links.
- Vocabulary create/edit/delete management across supported languages.
- Structural publishing-readiness checks and curriculum quality/coverage dashboard.
- Learner issue review and administrator responses.

Structural curriculum checks do not replace expert review of linguistic accuracy, translation quality, pedagogy, or answer correctness.

## Repository layout

- apps/web — React learner and administrator application
- apps/api — Express API
- supabase/migrations — versioned database schema, security, RPC, and content migrations
- scripts/qa — offline regression checks
- tests/browser — Playwright browser acceptance tests
- docs — architecture, database, setup, feature, and submission documentation
- .github/workflows — GitHub Actions CI

## Local setup

Requirements: Node.js 22 LTS (or newer supported LTS) and npm.

1. Install dependencies with npm ci.
2. Copy apps/web/.env.example to apps/web/.env.local.
3. Copy apps/api/.env.example to apps/api/.env.
4. Configure the Supabase URL and publishable key for the web app and API. Keep secret/service-role keys server-side only.
5. Start both workspaces with npm run dev.

The web app runs on port 5173 and the API on port 5000 by default. See docs/setup.md for details.

## Validation

Run from the repository root:

    npm run typecheck
    npm run qa:offline
    npm run build
    npm run test:e2e

GitHub Actions runs typechecking, offline QA, production builds, and Playwright browser acceptance tests for pushes to main and pull requests targeting main.

The Playwright suite covers public learner entry points and desktop/mobile/tablet responsive smoke checks. An authenticated learner journey is included but skipped unless dedicated non-production Supabase credentials and explicit test-mutation opt-in are configured. CI success therefore does not mean every authenticated learner flow, language, lesson, or administrator workflow has been exhaustively tested.

## Important verification boundaries

- Phase 1 registration, registration email, sign-in, password recovery/reset, and additional-language selection were manually tested.
- The Phase 2 dashboard was manually refreshed and tested after its database RPC was applied.
- Phase 6 language-scoped insights and Phase 7 gamification/leaderboard still require the outstanding manual checks listed in docs/final-submission.md.
- Phase 9 added automated desktop/mobile/tablet browser coverage for public entry points. It is not a complete responsive audit of every authenticated screen.
- Browser speech playback depends on voices installed in the learner's browser and operating system. LinguaNest does not use paid TTS services.
- Comprehensive native-speaker review of all language content remains necessary.
- A migration file in Git is not proof that it has been applied to a hosted database. Verify the target Supabase project and migration history before database work.
- Production is deployed on Vercel at https://linguanest-beige.vercel.app/. The Express API is deployed on Render at https://linguanest-api.onrender.com, and the authenticated dashboard integration was manually verified against the live API. See docs/final-submission.md for deployment details and remaining release checks.

## Security principles

- Never commit environment files, access tokens, or secrets.
- Keep Supabase secret/service-role keys out of browser code.
- Enable Row Level Security on exposed tables and scope learner records to the authenticated user.
- Derive administrator permissions from trusted role records, not user-editable Auth metadata.
- Keep protected exercise answers in the private schema and evaluate submissions through authenticated database functions.
- Validate authorization on every privileged operation.
- Configure production authentication redirect/email settings and leaked-password protection before public launch.

## Documentation

- docs/final-submission.md — HR deliverables, deployment details, and current submission status
- docs/architecture.md — application architecture and security boundaries
- docs/database-foundation.md — hosted database and migration workflow
- docs/data-model.md — logical data model
- docs/er-diagram.md — ER diagram based on the hosted Supabase foreign-key metadata
- docs/screenshots/README.md — required screenshot capture checklist
- docs/authentication-and-onboarding.md — authentication and language selection
- docs/learner-dashboard.md — dashboard metrics
- docs/learning-lessons.md — curriculum, exercises, vocabulary, and speech
- docs/progress-analytics.md — learner progress and insights
- docs/gamification.md — XP, challenges, and leaderboard
- docs/phase-19-english-course.md — English default course
- docs/setup.md — local development
