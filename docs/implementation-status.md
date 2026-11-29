# Implementation status

## Foundation
- [x] Private GitHub repository verified.
- [x] React + TypeScript + Vite workspace scaffolded.
- [x] Tailwind CSS and Phosphor icons configured.
- [x] Express 5 + TypeScript API scaffolded.
- [x] Supabase browser client uses publishable key only.
- [x] API bearer-token verification uses Supabase Auth getUser.
- [x] Initial architecture and logical data model documented.
- [x] Local dependency installation completed and lockfile generated.
- [x] Local web/API typecheck and production build passed.

## Supabase
- [x] Dedicated LinguaNest project created in Mumbai.
- [x] Versioned schema migrations committed and deployed to the dedicated Supabase project.
- [x] RLS policies and grants implemented; advisor and privilege checks completed.
- [ ] Authentication redirect and email settings configured.
- [x] Initial nine-language catalogue seeded.

## Product
- [x] Initial landing-page scaffold.
- [x] Email/password registration, login, session restoration, and sign-out implemented and runtime-verified.
- [x] Language onboarding, active enrolment display, and atomic language switching implemented and runtime-verified.
- [x] Learner dashboard implemented and browser-verified; lesson-dependent metrics are backed by Phase 8 progress records where applicable.
- [x] Initial French beginner lessons and interactive lesson exercises implemented and browser-verified.
- [x] Multi-question lesson flow, answer choices, learner-visible hints, retry feedback, and per-question progress tracking implemented; additional quiz formats remain separate work.
- [x] Initial per-user, per-language lesson progress and completion persistence implemented and browser-verified for French.
- [x] Role-gated administrator workspace and secure lesson/exercise content editor implemented; local typecheck/build and browser acceptance pending.
- [ ] Responsive and accessibility verification.

## Phase 9 — multilingual content expansion
- [x] Reusable content standards, language sequence, technical approach, and acceptance criteria documented in `docs/multilingual-content-expansion.md`.
- [x] French beginner starter pack seeded and browser-verified (six categories).
- [x] German beginner starter pack seeded and browser-verified (six categories).
- [x] Spanish beginner starter pack seeded and browser-verified (six categories).
- [x] Japanese beginner starter pack seeded and browser-verified (six categories).
- [x] Korean beginner starter pack seeded (six categories); expanded exercise flow awaits local browser acceptance.
- [x] Tamil, Hindi, Chinese, and Arabic beginner packs seeded (six categories each; 18 questions per language).
- [x] Language-aware speech locale mapping implemented with graceful unsupported-voice handling; cross-language browser verification pending.
- [x] Exercise hints and answer choices populated for every published exercise.
- [x] All nine languages have six published beginner lessons across all six learning categories.
- [x] Learner confirmed browser acceptance for all nine languages, answer choices, hints, retries, lesson completion, and progress persistence.
- [x] French elementary pack seeded: six additional lessons across all categories, with three questions per lesson.
- [x] German elementary pack seeded: six additional lessons across all categories, with three questions per lesson.
- [x] Both elementary packs have 18 exercises each; local browser acceptance is pending.
- [x] Existing French, German, Spanish, Japanese, and Korean lessons expanded to two questions each; Tamil, Hindi, Chinese, and Arabic packs contain three questions per lesson.

A checkbox indicates that the implementation exists; items explicitly marked as pending still require local or end-to-end verification. French, German, Spanish, and Japanese starter content was previously browser-verified. The learner confirmed that the expanded multi-question experience and all nine language packs work in the local browser.

- [x] Spanish elementary pack seeded: six lessons across all categories, three questions per lesson (18 exercises and protected answers).
- [x] Japanese elementary pack seeded: six lessons across all categories, three questions per lesson (18 exercises and protected answers).
- [x] Spanish and Japanese elementary migrations applied to hosted LinguaNest Supabase; local browser acceptance is pending.
- [x] Current hosted content total: 78 published lessons, 204 exercises, and 204 protected answer keys across beginner and elementary levels.


## Phase 10 completion — all nine elementary packs
- [x] Elementary lessons published for all nine supported languages, six lessons per language (one per shared category).
- [x] Each elementary lesson has three multiple-choice exercises with hints and protected expected answers/explanations.
- [x] Remaining Korean, Tamil, Hindi, Chinese, and Arabic elementary packs deployed in one migration: `20261128184800_remaining_elementary_language_packs.sql`.
- [x] Hosted database verification confirms 108 published lessons, 294 exercises, and 294 protected answer keys across beginner and elementary levels; all 18 language/level packs have six categories.
- [ ] Local typecheck/build and elementary browser acceptance across the nine languages.

The database content is deployed. Do not mark elementary browser acceptance complete until the learner runs the local checks and tests the lessons.


## Phase 11 — administrator content management
- [x] Administrator role assigned to the verified owner account; no public self-service role promotion.
- [x] Added admin-only RPCs to list lesson content and securely create/update lessons, exercises, hints, answer keys, and explanations.
- [x] Exercise answer keys remain in the private schema; authenticated browser clients cannot query that table directly.
- [x] Admin RPCs verify the caller's `user_roles.role = 'admin'` on every request.
- [x] Added an administrator workspace with language/level filters, lesson editing, draft/publish control, exercise editing, and protected answer-key submission.
- [x] Added database validation for required lesson/exercise fields, valid multiple-choice options, non-empty published lessons, and safe exercise reordering.
- [x] Prevented removal of exercises that already have learner attempts, preserving learning history.
- [ ] Local typecheck/build and browser acceptance for administrator and learner accounts.


## Phase 14 — expanded quiz system
- [x] Added matching-pair and sentence-arrangement exercise types to the learner exercise flow.
- [x] Added admin authoring controls and structured-answer guidance for both formats.
- [x] Added client-side validation for matching pairs and sentence token arrays.
- [x] Added a database migration to permit the new exercise types and evaluate protected structured answer keys through the existing authenticated submission RPC.
- [x] Local typecheck/build and learner/admin browser acceptance passed for matching-pair authoring and submission, incorrect-answer retries, sentence arrangement, completion persistence, and backward compatibility with existing exercise types.

See `docs/expanded-quiz-system.md` for formats, security details, and the acceptance checklist.

## Phase 13 — vocabulary learning system
- [x] Added a multilingual vocabulary catalogue with language, level, category, native term, English meaning, pronunciation guide, part of speech, and example sentence.
- [x] Seeded 12 published vocabulary items for each of the nine supported languages (six beginner and six elementary per language): 108 items total.
- [x] Added learner vocabulary search, level/category filters, reveal-and-review cards, browser pronunciation, and per-user known/learning status.
- [x] Vocabulary review progress is stored per authenticated user and vocabulary item; review writes use an authenticated, language-enrolment-checked RPC.
- [x] Added admin vocabulary list, create/edit, publish/unpublish, and guarded deletion controls through admin-checked RPCs.
- [x] Enabled RLS on vocabulary and learner progress tables; learners can read only published items for their active language and only their own progress.
- [x] Local typecheck/build and learner/admin acceptance verified for search/filtering, flashcard reveals, review count persistence, language switching, and admin publishing/editing/unpublishing.

## Phase 15 — progress analytics
- [x] Added authenticated, language-scoped progress analytics RPC returning lesson completion, quiz accuracy, practice attempts, and vocabulary knowledge metrics.
- [x] Added category-level performance breakdown across all six learning categories with separate accuracy calculations and empty-state handling.
- [x] Added seven-day daily activity chart and four-week weekly activity chart aggregating exercise submissions and lesson completions.
- [x] Maintained separation of cumulative vocabulary review counts from session activity charts.
- [x] Enforced strict security invoker, authentication, and active language enrolment checks on the analytics RPC.
- [x] Integrated `ProgressAnalytics` dashboard component with responsive multi-column layouts and zero-attempt empty states.
- [x] Local typecheck/build and learner browser acceptance passed for all four summary cards, accuracy and attempt tracking, lesson completion updates, category isolation, activity charts, language switching, multi-user isolation, and mobile viewport responsiveness.

See `docs/progress-analytics.md` for schema, security details, and the acceptance checklist.


## Phase 16 — gamification

- [x] Added a protected XP ledger and per-language daily goal settings with RLS and owner-only reads.
- [x] Correct exercise completion awards 10 XP once per exercise; first lesson completion awards a 25 XP bonus once per lesson.
- [x] Vocabulary review awards 2 XP per vocabulary item per India-local calendar day, while preserving review counts.
- [x] Added server-derived language-specific XP totals, daily goal progress, 100-XP levels, consecutive-day streaks and achievement milestones.
- [x] Added an authenticated goal update RPC with active-language validation and bounded 10–200 XP values.
- [x] Added learner gamification dashboard with XP, levels, streaks, daily goal selection and achievements.
- [x] Learning and vocabulary components trigger reward refresh after qualifying activity.
- [x] Hosted database security and transactional duplicate-reward checks passed; test transactions were rolled back.
- [x] Local typecheck passed for web and API; production builds passed for web and API.
- [x] Browser acceptance passed for XP awards, duplicate-reward prevention, lesson completion bonus, same-day vocabulary reward limit, daily goal persistence, language isolation, and 320px mobile responsiveness.
- [x] Phase 16 acceptance complete; see `docs/gamification.md` for the full acceptance checklist.

See `docs/gamification.md` for reward values, streak rules, database protections and acceptance details.


## Phase 18A — French beginner content expansion

- [x] Added two new published beginner lessons in each of the six learning categories (12 new French lessons).
- [x] Added four exercises per new lesson (48 new exercises) using multiple-choice, fill-in-the-blank, listening, matching, and sentence-order formats.
- [x] Added learner hints and protected expected answers/explanations for all 48 new exercises.
- [x] Preserved existing lessons, learner progress, attempts, vocabulary progress, and XP history.
- [x] Applied the French content migrations to the dedicated LinguaNest Supabase project and verified three beginner lessons per category, 48 new exercises, and 48 protected answer keys.
- [x] Local pull, typecheck/build, and French learner/admin browser acceptance passed for all 18 beginner lessons, 48 new exercises across all five formats, hints, retries, completion persistence, and XP award rules.

## Phase 18B — German beginner content expansion

- [x] Added two new published beginner lessons in each of the six learning categories (12 new German lessons).
- [x] Added four exercises per new lesson (48 new exercises), covering multiple choice, fill-in-the-blank, listening, matching, and sentence ordering.
- [x] Added learner hints and protected expected answers/explanations for all 48 exercises.
- [x] Preserved existing German lessons, learner progress, attempts, vocabulary progress, and XP history.
- [x] Applied the migration to the dedicated LinguaNest Supabase project and verified three published beginner lessons per category, 48 new exercises, and 48 protected answer keys.
- [x] Local pull, typecheck/build, and German learner/admin browser acceptance passed; learner confirmed all 18 beginner lessons, all 12 new lessons, five exercise formats, hints, retries, progress persistence, and admin content visibility.


## Phase 18C — Spanish beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Spanish to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129130000_spanish_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.


## Phase 18D — Japanese beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Japanese to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129140100_japanese_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.


## Phase 18E — Korean beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Korean to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129140200_korean_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.


## Phase 18F — Tamil beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Tamil to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129140300_tamil_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.


## Phase 18G — Hindi beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Hindi to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129140400_hindi_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.


## Phase 18H — Chinese beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Chinese to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129140500_chinese_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.


## Phase 18I — Arabic beginner content expansion

- [x] Added 12 published Beginner lessons, two per learning category, bringing Arabic to 18 published Beginner lessons.
- [x] Added 48 exercises with learner hints and protected expected answers/explanations.
- [x] Preserved existing lessons and learner progress/history.
- [x] Applied migration `20261129140600_arabic_beginner_content_expansion.sql` to the dedicated LinguaNest Supabase project.
- [ ] Local pull, typecheck/build, and learner/admin browser acceptance.
