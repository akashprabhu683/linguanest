# LinguaNest

**Learn. Practice. Communicate.**

A full-stack language-learning platform built for the SEAD individual project.

## Stack
- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Node.js, Express 5, TypeScript
- Database and authentication: Supabase (PostgreSQL + Supabase Auth)
- Speech: Web Speech API

## Languages
English is a permanent default learning course. Learners can also choose one additional learning language: French, German, Spanish, Japanese, Korean, Tamil, Hindi, Chinese, or Arabic. Progress, vocabulary reviews, analytics, daily goals, and rewards are tracked independently for each course.

## Repository layout
- `apps/web` — responsive student and admin web application
- `apps/api` — Express API
- `supabase` — database configuration and migrations
- `docs` — architecture, schema, setup, and testing notes

## Local setup
Requirements: Node.js 22 LTS (or newer supported LTS) and npm.

1. Install dependencies: `npm install`
2. Copy `apps/web/.env.example` to `apps/web/.env.local`.
3. Copy `apps/api/.env.example` to `apps/api/.env`.
4. Fill in the Supabase URL and publishable key. Keep secret/service-role keys server-side only.
5. Start both apps: `npm run dev`

The web app runs on port 5173 and the API on port 5000.

## Project status
- Workspace foundation committed.
- Phase 5 database foundation deployed: profiles, trusted user roles, supported languages, and learner language enrolments.
- Phase 6 authentication and onboarding implemented and locally verified: email/password sign-up and sign-in, session restoration, sign-out, language selection, and language switching.
- Phase 7 learner dashboard implemented: live profile/language data, English default, learning-area overview, and honest pending states for metrics that require lesson/progress records.
- Nine additional learning languages are available alongside the English default course.
- Row Level Security enabled and Data API grants restricted on all Phase 5 tables.
- Phase 8 lesson foundation deployed: six French beginner lessons across the required learning areas, exercises, answer evaluation, and per-user lesson progress; local acceptance is pending.
- Phase 9 multilingual beginner content and Phase 10 elementary content are seeded for all nine languages.
- Phase 11 administrator lesson/exercise management is implemented.
- Phase 13 vocabulary learning is implemented in source and deployed to the dedicated database: 108 starter entries across nine languages and two levels, learner review tracking, and admin vocabulary management. Local typecheck/build and learner/admin browser acceptance passed.
- Phase 14 matching and sentence-arrangement quiz formats are implemented, deployed to Supabase, and learner/admin browser acceptance has passed.
- Phase 15 progress analytics are implemented in source and deployed to Supabase; local typecheck/build and learner browser acceptance are pending.
- Phase 16 gamification and per-language daily goals are implemented and deployed; Phase 17 profile preferences are implemented; Phase 18 expanded all nine additional-language beginner courses to 18 lessons each.
- Phase 19A English default course is deployed: 18 beginner lessons, 6 elementary lessons, 72 exercises with protected answer keys, 12 vocabulary entries, and independent progress/rewards. Admin content management includes English.
- Browser acceptance and local typecheck/build for Phase 19A are pending; deployment of the website remains a separate approval-gated task.

See [Phase 19 English Course](docs/phase-19-english-course.md) for English course coverage and acceptance checks.\n\nSee [Learner Dashboard](docs/learner-dashboard.md) for Phase 7 scope and current metric limitations. See [Learning Lessons](docs/learning-lessons.md) for Phase 8 content coverage, database access rules, and acceptance checks.

See [Database Foundation](docs/database-foundation.md) for the deployed schema, security model, migrations, and verification notes. See [Authentication and Onboarding](docs/authentication-and-onboarding.md) for the client flow and runtime acceptance checklist.

## Security
- Never commit environment files or secrets.
- All exposed database tables must have Row Level Security enabled.
- Authorization must rely on trusted role data, never user-editable auth metadata.
- Student data is scoped to the authenticated user.
- Never expose Supabase secret or service-role keys in browser code.
