# LinguaNest

**Learn. Practice. Communicate.**

A multilingual language-learning platform built for the SEAD individual project.

## Technology stack

- Frontend: React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router
- Backend: Node.js 22, Express 5, TypeScript
- Database and authentication: Supabase PostgreSQL and Supabase Auth
- Validation and HTTP security: Zod, Helmet, CORS
- Speech: Browser Web Speech API
- CI: GitHub Actions

## Supported courses

English is the permanent default course. Learners can also select one additional language:

French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, or Modern Standard Arabic.

Progress, vocabulary reviews, analytics, daily goals, and rewards are tracked independently for each course.

## Curriculum

Each of the nine additional-language courses has six available stages:

1. Foundations (Pre-A1)
2. Words & Vocabulary (A1)
3. Grammar & Sentences (A1–A2)
4. Reading & Writing (A2–B1)
5. Communication (B1–B2)
6. Fluency & Mastery (B2–C1+)

The current hosted database snapshot contains:

- 95 published lessons per additional language (855 total).
- 4,044 exercises with 4,044 protected answer keys across those nine languages.
- 21 available curriculum modules per additional language (189 total).
- 54 available target-language stage combinations.
- At least three exercises in every published target-language lesson.

English remains on the LearningHub experience rather than the nine-language six-stage curriculum map. The current hosted snapshot contains 29 published English lessons (23 Beginner and 6 Elementary), 87 exercises, and 12 published vocabulary entries.

## Learning features

- Email/password registration, sign-in, sign-out, session restoration, and password recovery.
- Learner profile and account preferences.
- Five exercise types: multiple choice, fill in the blank, listening, matching, and sentence order.
- Hints, answer feedback, retries, lesson completion, and persistent progress.
- Vocabulary search, level/category filters, flashcard reveal, pronunciation, and review tracking.
- Per-course progress analytics, daily goals, challenges, XP, achievements, and streak-related tracking.
- Administrator lesson, exercise, and vocabulary content management.
- Browser speech playback when a matching language voice is installed.

## Repository layout

- `apps/web` — React learner and administrator application
- `apps/api` — Express API
- `supabase/migrations` — database schema, security, RPC, and content migrations
- `docs` — architecture, schema, setup, and phase documentation
- `.github/workflows` — CI workflow

## Local setup

Requirements: Node.js 22 LTS (or newer supported LTS) and npm.

1. Install dependencies: `npm install`.
2. Copy `apps/web/.env.example` to `apps/web/.env.local`.
3. Copy `apps/api/.env.example` to `apps/api/.env`.
4. Configure the Supabase URL and publishable key. Keep secret/service-role keys server-side only.
5. Start both applications: `npm run dev`.

The web app runs on port 5173 and the API on port 5000.

## Validation commands

```bash
npm run typecheck
npm run build
```

GitHub Actions runs both commands on pull requests targeting `main` and pushes to `main`.

The current CI workflow checks TypeScript and production builds. It does not yet run a dedicated unit, integration, or end-to-end browser test suite.

## Current implementation and verification status

- 134 Supabase migrations are recorded in the hosted database.
- All 13 recorded implementation/reliability pull requests have been merged.
- Latest recorded main-branch CI run passed.
- Target-language content and protected answer-key integrity audits passed with zero missing keys, zero unmapped published target lessons, and zero target lessons with fewer than three exercises.
- Every public table has RLS enabled and at least one policy in the current database audit.
- Ten public SECURITY DEFINER functions use a fixed empty search_path; none is executable by the anon role.
- Express currently provides the health-check and authenticated identity endpoints. Core learning operations use Supabase queries and protected PostgreSQL RPCs.
- Browser acceptance has been performed for selected earlier course workflows, but comprehensive testing across all nine languages and all six stages remains pending.
- Native-speaker linguistic review remains pending.
- Production website deployment has not been performed as part of the current implementation work.

## Security

- Never commit environment files or secrets.
- All exposed public database tables must have Row Level Security enabled.
- Authorization relies on trusted role data, never user-editable Auth metadata.
- Learner records are scoped to the authenticated user.
- Protected exercise answers are stored in the private schema and evaluated through authenticated RPCs.
- Never expose Supabase secret or service-role keys in browser code.
- Enable Supabase leaked-password protection before production launch.

## Further documentation

- [Database Foundation](docs/database-foundation.md)
- [Authentication and Onboarding](docs/authentication-and-onboarding.md)
- [Learner Dashboard](docs/learner-dashboard.md)
- [Learning Lessons](docs/learning-lessons.md)
- [English Default Course](docs/phase-19-english-course.md)
