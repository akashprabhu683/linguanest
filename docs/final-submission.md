# LinguaNest — Project Documentation and Submission Record

**Last updated:** 14 December 2026  
**Source baseline:** `main` commit `66589769a0d65ec6a8d7338f0dbc5ecb06491661`

## 1. Project information

- **Project:** LinguaNest — Multilingual Language Learning Website
- **Tagline:** Learn. Practice. Communicate.
- **Repository:** https://github.com/akashprabhu683/linguanest
- **Production frontend:** https://linguanest-beige.vercel.app/
- **Production API:** https://linguanest-api.onrender.com
- **API health endpoint:** https://linguanest-api.onrender.com/api/health
- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS 4
- **Backend:** Node.js 22, Express 5, TypeScript
- **Database and authentication:** Supabase PostgreSQL and Supabase Auth
- **Deployment:** Vercel (frontend), Render (API), Supabase (database/authentication)

LinguaNest is a multilingual web application for structured language learning. Learners study through lessons, interactive exercises, vocabulary review, quizzes, progress tracking, and gamification. Administrators manage learning content and review learner activity.

## 2. HR expected deliverables

The HR project brief's **Expected Deliverables** section specifies the following items:

| No. | Expected deliverable | Project evidence | Status |
| ---: | --- | --- | --- |
| 1 | Complete working web application | Deployed application at https://linguanest-beige.vercel.app/ | Deployed; automated checks passed; not every authenticated workflow was re-tested in the final documentation pass |
| 2 | Frontend source code | `apps/web/` in the GitHub repository | Included |
| 3 | Backend source code | `apps/api/` in the GitHub repository | Included |
| 4 | Database schema and configuration documentation | `supabase/migrations/`, `docs/database-foundation.md`, `docs/data-model.md`, `docs/er-diagram.md`, and `docs/setup.md` | Included |
| 5 | GitHub repository link | https://github.com/akashprabhu683/linguanest | Available |
| 6 | Live deployment URL | https://linguanest-beige.vercel.app/ | Available |
| 7 | Project documentation | `README.md` and the `docs/` directory | Included |
| 8 | Screenshots of the completed application | `docs/screenshots/` | Capture guide added; actual screenshots still need to be placed in the folder |

The HR brief does not separately name a README, ER diagram, system architecture diagram, SRS, or demo video as individual mandatory deliverables. The README and diagrams are included as supporting project documentation. The screenshot deliverable is explicitly required.

## 3. Application scope and implemented features

### 3.1 Learner functionality

- Email/password registration, sign-in, sign-out, session restoration, and password recovery/reset.
- English as the default course, with one active additional language selected by the learner.
- Nine additional-language choices: French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, and Modern Standard Arabic.
- Six learning categories: vocabulary, grammar, sentence formation, pronunciation, reading comprehension, and everyday conversations.
- Structured lessons with hints, answer feedback, retries, and persistent progress.
- Five exercise formats: multiple choice, fill in the blank, listening, matching, and sentence order.
- Vocabulary search, filters, flashcards, pronunciation playback, and review tracking.
- Persistent quiz sessions, saved results, answer history, and scoring.
- Language-specific progress insights, category accuracy, daily/weekly activity, and activity calendar.
- Daily goals, XP, levels, streaks, achievements, challenges, and a weekly language-specific leaderboard.
- Learner lesson-issue reporting and feedback status.

English is the permanent default course. Additional-language enrolment and learning history are stored separately. Switching the active additional language does not combine or erase previous language progress.

### 3.2 Administrator functionality

- Administrator overview and content/learner activity statistics.
- Searchable learner directory and learner progress views.
- Learner account suspension and restoration through privileged server-side operations.
- Lesson creation, editing, preview, draft/publish controls, and guarded deletion of lessons without learner history or curriculum links.
- Exercise authoring and protected answer-key management.
- Vocabulary create, edit, publish/unpublish, and guarded deletion.
- Curriculum quality/coverage information and issue-report responses.
- Language catalogue management for the ten supported language codes, including display/native names and enrolment availability.

**Documented scope boundaries:** Permanent user-account deletion is intentionally unavailable to preserve learner history. Adding arbitrary language codes and deleting supported language definitions are not implemented; the catalogue controls manage the existing supported languages. The course administration view is currently statistics-oriented.

## 4. Technology and architecture

### Frontend

- React 19
- TypeScript
- Vite 7
- Tailwind CSS 4
- React Router
- Phosphor Icons
- Browser Web Speech API for pronunciation playback

### Backend

- Node.js 22
- Express 5
- TypeScript
- Zod request validation
- Helmet and CORS
- Supabase Auth token verification

### Database and authentication

- Supabase PostgreSQL
- Supabase Auth
- Row Level Security (RLS)
- SQL migrations and authenticated database functions/RPCs

### Hosting

- Vercel for the frontend
- Render free-tier service for the Express API
- Supabase for database and authentication

See [architecture.md](architecture.md) for application boundaries and data flow.

## 5. Database schema and configuration documentation

The database documentation package is:

- [Database foundation and migration workflow](database-foundation.md)
- [Logical data model](data-model.md)
- [Entity Relationship Diagram](er-diagram.md)
- [Local setup and environment configuration](setup.md)
- [Versioned SQL migrations](../supabase/migrations/)

The live schema contains identity/profile and role records, language enrolments, categories, lessons, exercises, protected exercise answers, lesson progress and attempts, quiz sessions, vocabulary and review progress, gamification records, curriculum structures, learner stage progress, and lesson issue reports.

Supabase Auth's `auth.users` table is managed by Supabase and referenced by the application tables. Expected answers and explanations are stored separately in the `private` schema rather than being returned as learner-facing exercise content.

### Configuration variables

The local setup guide documents the configuration variables used by the web and API workspaces. In summary:

**Web application**
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_API_BASE_URL`

**API**
- `PORT`
- `NODE_ENV`
- `WEB_ORIGIN`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Never put Supabase secret/service-role keys in browser-accessible variables or commit environment files. Refer to [setup.md](setup.md) for the full setup instructions.

### Database security note

The live schema metadata inspection on 14 December 2026 showed RLS enabled on the application's public tables and on `private.lesson_exercise_answers`. Supabase's advisor flagged `private.admin_email_allowlist` because RLS is disabled. A read-only privilege inspection found that the `anon` and `authenticated` roles have neither `USAGE` on the `private` schema nor `SELECT`/`INSERT` privileges on that table. It was not exposed to those client roles through the inspected grants. RLS remains a defense-in-depth hardening consideration; no database change was made during documentation preparation.

## 6. Deployment information

| Component | Production location |
| --- | --- |
| Frontend | https://linguanest-beige.vercel.app/ |
| Backend API | https://linguanest-api.onrender.com |
| API health | https://linguanest-api.onrender.com/api/health |
| Source repository | https://github.com/akashprabhu683/linguanest |
| Database migrations | https://github.com/akashprabhu683/linguanest/tree/main/supabase/migrations |

The production frontend is configured to use the hosted Express API at `https://linguanest-api.onrender.com/api`. The dashboard API verifies the learner's Supabase access token and forwards the same user JWT to the SECURITY INVOKER dashboard RPC, preserving the database's RLS and language-access checks. The API does not use a service-role key for this dashboard request.

The final acceptance audit reported HTTP 200 from the production frontend and the API health endpoint. The API health response was `{"status":"ok","service":"linguanest-api"}`.

## 7. Automated quality results already recorded

The final audit on the source baseline above reported:

| Check | Recorded result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm run qa:offline` | 30/30 checks passed |
| `npm test --workspace @linguanest/api` | 2/2 tests passed |
| `npm run build` | Frontend and backend builds passed |
| `npm audit --registry=https://registry.npmjs.org` | 0 vulnerabilities |
| `npm audit --omit=dev --registry=https://registry.npmjs.org` | 0 vulnerabilities |
| Production frontend HTTP check | 200 |
| Production API health check | 200 |

These are the results from the recorded final audit; they were not re-run as part of this documentation-only update. Full live browser verification of all authenticated learner and administrator screens was not performed in that audit.

## 8. Verification boundaries and known limitations

- Registration, sign-in, password recovery/reset, language selection, and language-history retention were manually verified during earlier project work.
- The learner dashboard integration with the production API was previously manually confirmed.
- The latest audit passed the automated typecheck, offline QA, API unit tests, builds, and dependency audits.
- The latest audit did not complete live browser verification of every authenticated learner/admin workflow or every responsive screen.
- The weekly leaderboard's multi-learner ranking was not verified with multiple genuine learners earning XP in the same week. Do not create synthetic production activity to simulate this.
- Full linguistic review by qualified speakers is outside the automated structural checks. Translation quality, grammar, examples, pronunciation guidance, and answer correctness should not be represented as independently certified.
- Browser speech playback depends on the voices available in the learner's browser and operating system. No paid text-to-speech provider is used.

## 9. Screenshots

The HR brief explicitly requests screenshots of the completed application.

The capture checklist and recommended filenames are maintained in [`docs/screenshots/README.md`](screenshots/README.md). The actual image files have **not yet been added**. Add genuine production screenshots to that directory before marking the screenshot deliverable complete.

## 10. Submission checklist

- [x] Complete frontend source code in the repository.
- [x] Complete backend source code in the repository.
- [x] Database migrations and configuration documentation.
- [x] GitHub repository link.
- [x] Live deployment URL.
- [x] Project README and supporting documentation.
- [x] Logical data model.
- [x] ER diagram.
- [x] Architecture documentation.
- [ ] Actual production screenshots added to `docs/screenshots/`.
- [ ] Final submission package reviewed for completeness.

## 11. Project links

- [GitHub repository](https://github.com/akashprabhu683/linguanest)
- [Live application](https://linguanest-beige.vercel.app/)
- [Backend API health](https://linguanest-api.onrender.com/api/health)
- [Architecture](architecture.md)
- [Database foundation](database-foundation.md)
- [Data model](data-model.md)
- [ER diagram](er-diagram.md)
- [Setup guide](setup.md)
- [Screenshot capture checklist](screenshots/README.md)
