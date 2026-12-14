# LinguaNest — final submission and verification record

## Project

- Repository: https://github.com/akashprabhu683/linguanest
- Application: LinguaNest multilingual learning website
- Frontend: React 19, TypeScript, Vite 7
- Backend: Node.js 22, Express 5
- Database/authentication: Supabase PostgreSQL and Supabase Auth
- Hosted database project reference: kerjjriefofofqtlkfcx (Mumbai, ap-south-1)

## Delivery scope

The implementation follows the agreed ten phases:

1. Authentication and additional-language selection.
2. Learner dashboard.
3. Structured learning lessons.
4. Vocabulary practice and pronunciation support.
5. Quizzes and assessments.
6. Learning progress tracking.
7. Gamification.
8. Administrator dashboard and content management.
9. Testing and responsiveness.
10. Documentation and final submission.

English is the default course. Each learner can choose one additional language from French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, and Modern Standard Arabic. Progress and rewards remain scoped by learner and language.

## Implemented capabilities

### Learners

- Registration, email confirmation flow, sign-in, password recovery and reset, session restoration, and profile/preferences.
- English default course plus one active additional language, with retained history when the additional language changes.
- Six learning categories and structured lesson content.
- Multiple choice, fill-in-the-blank, listening, matching, and sentence-order exercises.
- Protected answer evaluation, hints, feedback, retries, and persistent completion.
- Persistent server-scored quiz sessions: answer attempts are linked to a session, first-attempt accuracy is calculated in PostgreSQL, eventual question completion is tracked separately, and learners can review their latest eight results per language.
- Vocabulary search/filtering, flashcards, review tracking, and browser-based pronunciation.
- Per-language progress analytics, category accuracy, daily/weekly activity, and activity calendar.
- Daily goals, XP, levels, streaks, achievements, daily challenges, and weekly language-specific leaderboard.
- Learner issue reporting and feedback status.

### Administrators

- Admin overview and learning-content statistics.
- Searchable user directory with learner account suspension/restoration through a JWT-verified Supabase Edge Function. The function verifies trusted administrator roles server-side; administrator accounts cannot be suspended through the UI. Permanent account deletion is intentionally not exposed so learning history is preserved.
- Learner progress and course statistics.
- Lesson creation/editing, exercise authoring, publish/unpublish controls, and guarded deletion of lessons with no learner progress, attempts, or curriculum links.
- Vocabulary create/edit/delete management.
- Course view is currently statistics-oriented, with partial language catalogue management: administrators can edit display/native names and availability for the ten supported language codes. Adding arbitrary language codes and deleting supported language definitions are not implemented.
- Permanent user account deletion is not implemented. Learner suspension/restoration is implemented; administrator accounts are protected.
- Curriculum quality/coverage tools and learner issue responses.
- Privileged operations use trusted administrator-role checks.

## Phase completion and verification

| Phase | Delivery status | Verification notes |
| --- | --- | --- |
| 1. Authentication and language selection | Implemented | User manually tested registration/email, login, forgot password/reset, language selection, and progress retention after switching. |
| 2. Learner dashboard | Implemented | Dashboard RPC migration applied to the correct Supabase project; RPC privileges checked; user manually confirmed the dashboard works. |
| 3. Structured lessons | Implemented | English curriculum mapping and multilingual lesson structures delivered. The hosted `complete_english_curriculum_mapping` migration was applied and verified on 2026-12-12; all 29 published English lessons in the six mapped categories are assigned to curriculum modules. Eighteen advanced lessons now pair their existing target-language examples with English translations, and speech plays only the target phrase. Full linguistic review is not implied. |
| 4. Vocabulary and pronunciation | Implemented | English default-course access fixed; browser voice setup guidance and retry flow included. |
| 5. Quizzes and assessments | Implemented | Five exercise formats supported. English MCQ, fill-in-the-blank, and listening practice appear in all 29 published lessons; matching and sentence-order practice each appear in four lessons. Protected answer rows remain in the private schema. Quiz sessions persist server-calculated first-attempt scores, eventual completion counts, and per-session attempts, with learner-visible recent history. |
| 6. Progress tracking | Implemented | Insights are language-scoped and regression-tested. Manual English/additional-language Insights verification remains outstanding. |
| 7. Gamification | Implemented | XP, challenges, achievements, streaks, and the weekly language-specific leaderboard are implemented. The user confirmed reward and achievement notification sounds work from learning pages after PR #93. A read-only production audit for the week beginning 2026-12-14 IST found five learner accounts, with one learner earning weekly XP (49 XP events across the project); the leaderboard's multi-learner ranking therefore remains unverified in live use. Full manual verification of vocabulary XP idempotency, daily challenge counting, and language switching remains outstanding. |
| 8. Admin dashboard | Partially implemented | Overview, learner account directory with guarded suspend/restore, learner progress, course statistics, lesson create/edit/publish, guarded deletion of unused/unlinked lessons, vocabulary CRUD, exercise authoring, issue responses, and guarded language display-name/availability management exist. Manual acceptance of the admin controls using an authorized administrator account remains outstanding. Permanent account deletion and full language-code CRUD are intentionally not implemented. |
| 9. Testing and responsiveness | Implemented | PR #73 merged after CI passed. Playwright checks cover public entry points at desktop, mobile, and tablet viewports. This is not a complete authenticated-screen responsive audit. |
| 10. Documentation | Completed | Documentation package merged in PR #74 after all required CI checks passed; this record is maintained as later verification is completed. |

## Backend API integration

The Express API provides the authenticated learner dashboard overview through `GET /api/dashboard/overview?language_code=<code>`. Express verifies the Supabase access token, validates the language code, then forwards the same user JWT to the existing SECURITY INVOKER dashboard RPC. This preserves the existing database RLS and language-access checks. No service-role key is used.

The frontend dashboard calls the Express endpoint in production. The API is deployed as the free-tier Render service at https://linguanest-api.onrender.com, and the Vercel production frontend is configured with `VITE_API_BASE_URL=https://linguanest-api.onrender.com/api`. The user manually confirmed that the live dashboard loads correctly and that the browser Network panel and console show no API errors. The endpoint forwards the authenticated learner JWT to the existing SECURITY INVOKER dashboard RPC; it does not use a service-role key.

## Automated validation

The repository root provides:

    npm run typecheck
    npm run qa:offline
    npm run build
    npm run test:e2e

The API workspace also provides:

    npm run test --workspace @linguanest/api

GitHub Actions runs TypeScript checks, offline QA, production builds, and Playwright browser tests for pushes to main and pull requests targeting main. API language-query tests use Node's built-in test runner through the existing `tsx` dependency.

The public browser tests cover landing, sign-in, administrator sign-in, and responsive public-entry behavior. The authenticated learner journey is present but skips unless a dedicated non-production Supabase project, test learner credentials, and explicit mutation opt-in are configured. Never enable mutation tests against the production project.

PR #93 (global learning reward notifications) passed both required CI jobs: typecheck/build/API/offline QA and browser acceptance. It was merged as `d0098c182b2a6ce419d73bd0a22f5191233f87d6`; the Vercel production deployment for that commit reached READY on 2026-12-14. The user then manually confirmed reward and achievement sounds work from learning pages.

## Database and security

The intended LinguaNest Supabase project is `kerjjriefofofqtlkfcx`. Verify the project reference and remote migration history before any hosted database change. Migration files in Git are not, by themselves, evidence of remote application.

The application uses RLS, least-privilege grants, protected answer storage in the private schema, authenticated RPCs for learning writes, and trusted role checks for administrator operations. Browser configuration must contain only the Supabase URL and publishable key. Never expose service-role or secret keys to the browser.

## Outstanding acceptance before public launch

- Manually verify Phase 6 Insights in English and the additional language.
- Complete Phase 7 checks for vocabulary XP, same-day duplicate prevention, daily challenge rewards, distinct-exercise counting, and language switching. Multi-learner leaderboard ranking still needs live verification with more than one genuine learner earning XP in the same week. Do not create synthetic production activity or alter learner records to simulate this.
- Manually inspect Phase 8 admin overview, learner suspension/restoration controls, user directory, learner progress, course statistics, and the language catalogue using an authorized administrator account. Test suspension only against a disposable learner account; existing JWTs can remain locally valid until token expiry even though Auth blocks new sign-ins and refreshes.
- Run authenticated end-to-end tests using a dedicated non-production Supabase project and isolated learner/admin fixtures.
- Complete responsive checks on authenticated learner and administrator screens, not only public pages.
- Review all languages with qualified speakers for translation, grammar, examples, pronunciation guidance, and answer correctness. Check Arabic right-to-left rendering in particular.
- The user reported that the production Supabase Auth Site URL, redirect allowlist, and server-side minimum password length of 8 have been configured. These dashboard settings have not been independently rechecked in this audit. The registration and password-reset forms also require at least 8 characters. Built-in leaked-password protection remains disabled: Supabase documents this feature as Pro-plan-and-above, while the linked organization is on the Free plan. This is intentional under the no-paid-services constraint; do not upgrade or add a paid password-checking service.
- Complete remaining admin operations only with safe account/course lifecycle semantics and appropriate authorization; do not permanently delete learner records or remove supported language definitions as a shortcut.

## Deployment status

- Frontend production URL: https://linguanest-beige.vercel.app/
- Latest verified frontend deployment: READY for commit `d0098c182b2a6ce419d73bd0a22f5191233f87d6` (PR #93).
- Express API: https://linguanest-api.onrender.com (free tier).
- Frontend production environment points to `https://linguanest-api.onrender.com/api`.
- Supabase Auth Site URL and redirect allowlist were reported configured by the user; not independently rechecked during this documentation update.

## Submission links

- Source repository: https://github.com/akashprabhu683/linguanest
- Database migrations: https://github.com/akashprabhu683/linguanest/tree/main/supabase/migrations
- Browser tests: https://github.com/akashprabhu683/linguanest/tree/main/tests/browser
- CI workflow: https://github.com/akashprabhu683/linguanest/tree/main/.github/workflows
- Documentation: https://github.com/akashprabhu683/linguanest/tree/main/docs

## Scope exclusions

No paid TTS provider, paid speech API, subscription, payment processing, AI tutor, or other paid external service is part of this implementation. No paid hosting plan or paid provider is required for the deployment.
