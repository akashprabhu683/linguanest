# LinguaNest

**Learn. Practice. Communicate.**

LinguaNest is a multilingual language-learning platform built as a full-stack web application. It provides structured courses, interactive exercises, progress insights, vocabulary practice, learner support, and administrator curriculum tools.

## Technology stack

- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router
- **Backend:** Node.js 22, Express 5, TypeScript
- **Database and authentication:** Supabase PostgreSQL and Supabase Auth
- **Validation and HTTP security:** Zod, Helmet, CORS
- **Icons:** Phosphor Icons
- **Speech:** Browser Web Speech API
- **CI:** GitHub Actions

## Languages and course structure

English is the permanent default course. Learners can also select one additional language:

- French
- German
- Spanish
- Japanese
- Korean
- Tamil
- Hindi
- Simplified Chinese
- Modern Standard Arabic

The nine additional-language courses use a six-stage curriculum structure:

1. Foundations (Pre-A1)
2. Words & Vocabulary (A1)
3. Grammar & Sentences (A1–A2)
4. Reading & Writing (A2–B1)
5. Communication (B1–B2)
6. Fluency & Mastery (B2–C1+)

English uses its dedicated Learning Hub experience. Course progress and learning activity are scoped by language, so switching courses does not combine their learning histories.

## Learner features

- Email/password registration, sign-in, sign-out, session restoration, and password recovery.
- Learner profile, account preferences, and course selection.
- Five exercise formats: multiple choice, fill in the blank, listening, matching, and sentence order.
- Teaching content, hints, answer feedback, retries, and persistent lesson completion.
- Vocabulary discovery with search and filters, flashcards, pronunciation, and review tracking.
- Per-course progress analytics, learning insights, exercise-strength summaries, and actionable recommendations.
- A 26-week activity calendar based on saved exercise attempts and completed lessons.
- Adaptive review for revisiting learning material that needs attention.
- Daily goals, challenges, XP, achievements, and learning rewards.
- Searchable lesson discovery in both the English Learning Hub and the curriculum experience.
- Lesson issue reporting and a learner feedback center for tracking report status and administrator responses.

## Administrator features

- Lesson, exercise, and vocabulary management across supported languages.
- Draft and publish controls, lesson preview, and structural publishing-readiness checks.
- Curriculum quality and coverage dashboard with prioritized improvement workflows.
- Structural lesson-content validation with issue locations.
- Learner lesson-issue review and feedback responses.

Curriculum quality checks are structural and workflow-oriented. They do not replace expert review of linguistic accuracy, translation quality, or answer correctness.

## Repository layout

- `apps/web` — React learner and administrator application
- `apps/api` — Express API
- `supabase/migrations` — versioned database schema, security, RPC, and content migrations
- `scripts/qa` — offline regression checks
- `docs` — architecture, schema, setup, and feature documentation
- `.github/workflows` — GitHub Actions CI

## Local setup

Requirements: Node.js 22 LTS (or newer supported LTS) and npm.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `apps/web/.env.example` to `apps/web/.env.local`.
3. Copy `apps/api/.env.example` to `apps/api/.env`.
4. Configure the required Supabase URL and publishable key for the web app. Configure the API environment separately. Keep secret/service-role keys server-side only.
5. Start the web and API workspaces:

   ```bash
   npm run dev
   ```

The web app runs on port 5173 and the API on port 5000 by default.

## Validation

Run the repository checks from the project root:

```bash
npm run typecheck
npm run qa:offline
npm run build
```

GitHub Actions runs all three commands for pull requests targeting `main` and pushes to `main`:

1. **Typecheck** — checks the web and API TypeScript workspaces.
2. **Offline QA** — runs the repository's deterministic regression scripts without requiring a live browser or production database.
3. **Build** — creates production builds for the web and API workspaces.

The CI workflow does not run end-to-end browser tests. Browser acceptance across every language, curriculum stage, learner workflow, and administrator workflow remains a separate verification task.

## Important verification boundaries

- Passing structural curriculum checks does not establish that lesson content is linguistically correct or pedagogically complete.
- Browser speech playback depends on the voices installed in the learner's browser and operating system.
- Comprehensive native-speaker review of all course content remains necessary.
- Do not treat repository migration files as proof that every migration has been applied to a hosted database. Verify the target Supabase project before planning or applying database changes.
- Production configuration, security settings, and deployment require their own environment-specific verification.

## Security principles

- Never commit environment files, access tokens, or secrets.
- Keep Supabase secret/service-role keys out of browser code.
- Enable Row Level Security on exposed public tables and scope learner records to the authenticated user.
- Derive administrator permissions from trusted role records, not user-editable Auth metadata.
- Keep protected exercise answers in the private schema and evaluate submissions through authenticated database functions.
- Validate authorization on every privileged operation.
- Enable leaked-password protection and configure production authentication redirect/email settings before a public launch.

## Further documentation

- [Architecture](docs/architecture.md)
- [Database Foundation](docs/database-foundation.md)
- [Data Model](docs/data-model.md)
- [Authentication and Onboarding](docs/authentication-and-onboarding.md)
- [Learner Dashboard](docs/learner-dashboard.md)
- [Learning Lessons](docs/learning-lessons.md)
- [Progress Analytics](docs/progress-analytics.md)
- [Gamification](docs/gamification.md)
- [English Default Course](docs/phase-19-english-course.md)
- [Local Setup](docs/setup.md)
