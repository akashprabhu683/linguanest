# LinguaNest — HR Submission Checklist

This document tracks only the eight deliverables explicitly listed in the HR project brief.

## Project details

- **Project:** LinguaNest — Multilingual Language Learning Website
- **Repository:** https://github.com/akashprabhu683/linguanest
- **Live application:** https://linguanest-beige.vercel.app/
- **Backend API:** https://linguanest-api.onrender.com
- **API health endpoint:** https://linguanest-api.onrender.com/api/health
- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS 4
- **Backend:** Node.js 22, Express 5, TypeScript
- **Database/authentication:** Supabase PostgreSQL and Supabase Auth
- **Hosting:** Vercel (frontend), Render (API), Supabase (database and authentication)

## Expected deliverables

| No. | HR-required deliverable | Where it is provided | Status |
| ---: | --- | --- | --- |
| 1 | Complete working web application | [Live application](https://linguanest-beige.vercel.app/) | Deployed |
| 2 | Frontend source code | [`apps/web/`](../apps/web/) in the repository | Included |
| 3 | Backend source code | [`apps/api/`](../apps/api/) in the repository | Included |
| 4 | Database schema and configuration documentation | [Database documentation](database-foundation.md), [data model](data-model.md), [setup/configuration](setup.md), and [SQL migrations](../supabase/migrations/) | Included |
| 5 | GitHub repository link | https://github.com/akashprabhu683/linguanest | Available |
| 6 | Live deployment URL | https://linguanest-beige.vercel.app/ | Available |
| 7 | Project documentation | [README.md](../README.md) and the database/setup documents linked above | Included |
| 8 | Screenshots of the completed application | `docs/screenshots/` | Pending genuine screenshots |

## Application summary

LinguaNest provides an English default course and one learner-selected additional language. Learners can study through six learning categories and five exercise formats, practise vocabulary, complete quizzes, review language-specific progress, and use goals and gamification features. Administrators can manage learning content and review learner activity.

## Database documentation

The database documentation identifies the Supabase project, describes the principal tables and relationships, explains environment configuration, and documents the SQL migration workflow. The versioned SQL files in `supabase/migrations/` define the physical schema and database security configuration.

## Screenshots

The HR brief requires screenshots but does not prescribe a fixed count or specific filenames. Capture a small set of genuine screenshots from the deployed application and place them in `docs/screenshots/`. Use authorized demo accounts and do not expose passwords, tokens, or private learner information.

See [the screenshot instructions](screenshots/README.md).

## Final status

- [x] Complete frontend source code is in the repository.
- [x] Complete backend source code is in the repository.
- [x] Database schema and configuration documentation is present.
- [x] GitHub repository link is available.
- [x] Live application URL is available.
- [x] Project documentation is present.
- [ ] Genuine application screenshots have been added to `docs/screenshots/`.

Only the screenshot deliverable remains to be assembled. No separate demo video, SRS, architecture diagram, or ER diagram is listed as an individual HR deliverable.
