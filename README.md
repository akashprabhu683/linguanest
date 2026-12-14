# LinguaNest

**Learn. Practice. Communicate.**

LinguaNest is a multilingual language-learning web application. Learners use structured lessons, interactive exercises, vocabulary review, quizzes, pronunciation support, progress tracking, and gamification. Administrators manage learning content and review learner activity.

## Technology stack

- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router
- **Backend:** Node.js 22, Express 5, TypeScript
- **Database and authentication:** Supabase PostgreSQL and Supabase Auth
- **Validation and security:** Zod, Helmet, CORS
- **Icons:** Phosphor Icons
- **Pronunciation:** Browser Web Speech API

## Languages and learning structure

English is the default course. Each learner can select one additional language: French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, or Modern Standard Arabic.

The additional-language courses use six curriculum stages, from Foundations (Pre-A1) through Fluency & Mastery (B2–C1+). Learning history and progress are kept separate by language.

## Main features

### Learners

- Registration, sign-in, sign-out, session restoration, and password recovery.
- Learner profile and additional-language selection.
- Six learning categories: vocabulary, grammar, sentence formation, pronunciation, reading comprehension, and everyday conversations.
- Five exercise formats: multiple choice, fill in the blank, listening, matching, and sentence order.
- Hints, answer feedback, retries, and saved lesson progress.
- Vocabulary search, flashcards, pronunciation playback, and review tracking.
- Quizzes with saved results and answer history.
- Language-specific progress insights and activity history.
- Daily goals, challenges, XP, levels, achievements, streaks, and weekly leaderboard.
- Lesson issue reporting and learner feedback.

### Administrators

- Overview of content and learner activity.
- Learner directory and progress views.
- Learner account suspension and restoration.
- Lesson creation, editing, preview, and draft/publish controls.
- Exercise authoring and vocabulary management.
- Curriculum quality/coverage information.
- Learner issue review and administrator responses.

## Repository structure

- `apps/web/` — React frontend for learners and administrators.
- `apps/api/` — Express backend API.
- `supabase/migrations/` — versioned database schema, security policies, functions, and content migrations.
- `docs/` — project, database, and setup documentation.

## Local setup

**Requirements:** Node.js 22 LTS (or a newer supported LTS release), npm, and Git.

1. Clone the repository.
2. Install dependencies from the repository root:

   `npm ci`

3. Copy the environment templates:
   - `apps/web/.env.example` to `apps/web/.env.local`
   - `apps/api/.env.example` to `apps/api/.env`
4. Configure the Supabase URL and publishable key for the web app and API. Configure the API origin as described in [docs/setup.md](docs/setup.md).
5. Start both applications:

   `npm run dev`

The frontend runs at `http://localhost:5173` and the API at `http://localhost:5000` by default.

Never commit environment files or expose Supabase secret/service-role keys in browser-accessible configuration.

## Database documentation

- [Database schema, security, and migration workflow](docs/database-foundation.md)
- [Logical data model](docs/data-model.md)
- [Environment configuration and local setup](docs/setup.md)
- [Versioned SQL migrations](supabase/migrations/)

The SQL migrations are the authoritative source for the physical database schema. The documentation describes the main entities, relationships, configuration, and safe migration workflow.

## Production

- **Application:** https://linguanest-beige.vercel.app/
- **Backend API:** https://linguanest-api.onrender.com
- **API health endpoint:** https://linguanest-api.onrender.com/api/health
- **GitHub repository:** https://github.com/akashprabhu683/linguanest

## HR submission

The repository contains the frontend and backend source code, database schema/configuration documentation, and project documentation. Genuine screenshots of the completed application are required in `docs/screenshots/`.

See [docs/final-submission.md](docs/final-submission.md) for the eight-item HR deliverables checklist and [docs/screenshots/README.md](docs/screenshots/README.md) for the concise screenshot list.
