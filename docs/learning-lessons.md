# Learning lessons — Phase 8 and multilingual content

## Delivered learning system

- Six learning categories are stored in public.learning_categories.
- Published lessons are stored by language and category in public.lessons.
- Lesson explanations and examples are structured JSON content.
- Exercises are stored separately from lesson content and support multiple choice, fill-in-the-blank, listening, matching pairs, and sentence arrangement.
- Learner progress is stored per authenticated user and lesson.
- Every exercise submission is recorded in public.lesson_attempts.
- A lesson is marked completed after the learner answers every exercise in that lesson correctly at least once.
- The React learning hub displays category cards, lesson lists, lesson content, exercises, feedback, and saved completion state.
- The listening exercise uses the browser Web Speech API for pronunciation playback where a matching language voice is installed. Locale mapping is defined for all nine supported languages; unsupported browser voices are reported clearly rather than silently using the wrong language.

## Published content coverage

### French — Elementary
Six additional lessons (one per category), with three questions per lesson. Topics: food and market shopping, regular -er verbs, daily routines, liaison, a weekday schedule, and asking for directions. Seeded; browser acceptance pending.

### German — Elementary
Six additional lessons (one per category), with three questions per lesson. Topics: travel and transport, modal verbs können and müssen, making plans, long and short vowels, a weekend plan, and a doctor visit. Seeded; browser acceptance pending.

All nine supported languages now have six published beginner lessons (one per category). French, German, Spanish, Japanese, and Korean lessons have two questions each; Tamil, Hindi, Chinese, and Arabic lessons have three questions each. Every exercise has selectable options, a learner-visible hint, and a protected answer/explanation. The Learning Hub now advances through all questions in a lesson and only marks the lesson complete after every exercise has been answered correctly.

### French — browser-verified
1. Vocabulary — Greetings and goodbyes
2. Grammar — Introducing the verb être
3. Sentence formation — Say your name
4. Pronunciation — Pronouncing bonjour
5. Reading comprehension — A short introduction
6. Everyday conversations — At the café

### German — browser-verified
1. Vocabulary — Greetings and goodbyes
2. Grammar — Introducing the verb sein
3. Sentence formation — Introduce yourself
4. Pronunciation — Pronouncing danke
5. Reading comprehension — A short introduction
6. Everyday conversations — At the bakery

### Spanish — browser-verified
1. Vocabulary — Greetings and goodbyes
2. Grammar — Introducing the verb ser
3. Sentence formation — Introduce yourself
4. Pronunciation — Pronouncing gracias
5. Reading comprehension — A short introduction
6. Everyday conversations — At the café

### Japanese — browser-verified
1. Vocabulary — Greetings and goodbyes
2. Grammar — Using は and です
3. Sentence formation — Introduce yourself
4. Pronunciation — Pronouncing ありがとう
5. Reading comprehension — A short introduction
6. Everyday conversations — At the café

### Korean — expanded; browser acceptance pending
1. Vocabulary — Greetings and goodbyes
2. Grammar — Using 은/는 and 입니다
3. Sentence formation — Introduce yourself
4. Pronunciation — Pronouncing 감사합니다
5. Reading comprehension — A short introduction
6. Everyday conversations — At the café

### Tamil — expanded; browser acceptance pending
Six lessons across all categories; three questions per lesson.

### Hindi — expanded; browser acceptance pending
Six lessons across all categories; three questions per lesson.

### Chinese (Simplified) — expanded; browser acceptance pending
Six lessons across all categories; three questions per lesson, with pinyin support in explanations.

### Arabic (Modern Standard) — expanded; browser acceptance pending
Six lessons across all categories; three questions per lesson. Text uses Arabic script and should be reviewed in right-to-left browser rendering.

French, German, Spanish, and Japanese have two questions per lesson after expansion. All nine languages now have published beginner content. The learner has confirmed that the expanded multi-question experience works across all nine languages.

## Database and access model

Migration: `20261128091342_learning_content_and_progress.sql`

Language content migrations:
- `20261128150000_german_beginner_content.sql`
- `20261128151500_spanish_beginner_content.sql`
- `20261128153000_japanese_beginner_content.sql`
- `20261128154500_korean_beginner_content.sql`
- `20261128170000_exercise_hints_and_answer_choices.sql`
- `20261128171000_tamil_expanded_beginner_content.sql`
- `20261128172000_hindi_expanded_beginner_content.sql`
- `20261128173000_chinese_expanded_beginner_content.sql`
- `20261128174000_arabic_expanded_beginner_content.sql`
- `20261128175000_expand_existing_language_practice.sql`

Public tables:
- learning_categories
- lessons
- lesson_exercises
- lesson_progress
- lesson_attempts

RLS is enabled on every new public table. Authenticated learners can read published content and only their own progress/attempt records. Browser roles have no direct INSERT or UPDATE privileges on progress or attempt records.

Correct answers and explanations used for evaluation are stored in `private.lesson_exercise_answers`, not in the public lesson/exercise response. The `start_lesson` and `submit_lesson_exercise` RPCs:
- require an authenticated user via auth.uid();
- verify that the lesson is published;
- verify that the learner is actively enrolled in that lesson's language;
- write progress and attempt records for the authenticated user only;
- use a fixed empty search_path;
- are executable by authenticated, not anon or PUBLIC.

These two narrowly scoped RPCs intentionally use SECURITY DEFINER because the browser must not be able to read answer keys or directly write completion records. The private answer table is not exposed to the Data API.

## Acceptance checklist for each language

- [ ] Select the language and confirm only its published lessons appear.
- [ ] Confirm all six categories contain one beginner starter lesson.
- [ ] Confirm native script, examples, and English translations render correctly.
- [ ] Submit incorrect and correct answers and confirm evaluation.
- [ ] Check pronunciation locale and unsupported-voice fallback.
- [ ] Complete a lesson and confirm progress persists for that language.
- [ ] Switch languages and confirm progress remains separate.
- [ ] Confirm existing French lessons and progress still work.

## Expanded multilingual learning experience

- Every lesson now supports multiple ordered exercises.
- Learners can reveal hints, select answer options, retry incorrect answers, and move to the next question after a correct answer.
- Answer keys and explanations remain in the private schema; public exercise rows expose only prompts, options, and hints.
- Lesson completion is computed across all exercises in the lesson.

## Phase 8 stopping condition

A signed-in learner can browse the six learning areas, open a published lesson, study its content, submit an exercise, receive evaluated feedback, and see completion saved to their own account. French has passed local typecheck/build and browser acceptance.

## Phase 10 elementary content — Spanish and Japanese

Migrations:
- `20261128180000_french_elementary_content.sql`
- `20261128181000_german_elementary_content.sql`
- `20261128182000_spanish_elementary_content.sql`
- `20261128183000_japanese_elementary_content.sql`

Spanish elementary lessons cover travel and transport, ser/estar in context, invitations and plans, stress and written accents, a weekend message, and hotel conversations. Japanese elementary lessons cover travel vocabulary, て-form requests, invitations and plans, long vowels and small っ, a weekend message, and hotel conversations. Each language has six published lessons and three multiple-choice exercises per lesson. Expected answers and explanations are stored only in the private answer table. Hosted database counts were verified after migration; local browser acceptance remains pending.


## Phase 10 elementary content — all nine languages

The elementary curriculum is now seeded for French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, and Modern Standard Arabic. Each language has one lesson in each of the six categories and three multiple-choice exercises per lesson. Hints are learner-visible; expected answers and explanations remain in `private.lesson_exercise_answers`.

Migrations for the final five languages:
- `20261128184800_remaining_elementary_language_packs.sql`

Hosted database verification confirms 108 published lessons and 294 exercises with 294 protected answer keys across both levels. Elementary browser acceptance still needs to be performed locally.


## Vocabulary library — Phase 13

The vocabulary library contains 108 published starter words: 12 per supported language, split between beginner and elementary levels. Each entry includes a native-script term, English meaning, pronunciation guide, part of speech, and an example sentence with translation.

Learners can search terms and meanings, filter by level and learning category, reveal meanings/examples as flashcards, play pronunciation where a matching browser voice is installed, and mark words as known or needing more practice. Review counts and status are persisted per authenticated learner and vocabulary item.

Vocabulary content is managed separately from lesson exercises. Admins can create, edit, publish/unpublish, and delete vocabulary entries. Deletion is blocked when learner progress exists; unpublishing preserves the record and review history.

The vocabulary tables use RLS. Learners can read only published words for their currently active learning language and their own progress. Review writes and admin mutations are handled by narrowly scoped RPCs with authentication, active-language, or admin-role checks as appropriate.

Phase 13 local typecheck/build and learner/admin browser acceptance passed for search/filter, flashcard reveal, persistent review counts, language switching, and admin vocabulary publishing/editing.


## Expanded quiz formats — Phase 14

Matching and sentence-arrangement exercise types are now supported by the learner lesson flow and admin lesson editor. Matching exercises store a protected JSON object mapping each prompt item to its meaning. Sentence-arrangement exercises store a protected JSON array containing the intended token order. The learner submits structured JSON to the existing authenticated answer-evaluation RPC; answer keys remain in the private schema. Admin authoring validates pair mappings and token arrays before saving.

The migration `20261128210000_matching_and_sentence_order_exercises.sql` expands the exercise-type constraint and updates the answer-evaluation function while preserving existing progress and attempts. Local typecheck/build and learner/admin browser acceptance are pending.


---

## Current implementation snapshot — 7 December 2026

The phase descriptions and acceptance notes above preserve the historical delivery record. The current hosted database has since been expanded substantially beyond the original beginner and elementary content.

### Current target-language curriculum

For each of French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, and Modern Standard Arabic:

- 95 published lessons.
- Six available curriculum stages: Foundations, Words & Vocabulary, Grammar & Sentences, Reading & Writing, Communication, and Fluency & Mastery.
- 21 available curriculum modules.
- Every published lesson is linked to exactly one curriculum module.
- Every published lesson has at least three exercises.

Aggregate target-language totals:

| Metric | Verified count |
|---|---:|
| Published lessons | 855 |
| Exercises | 4,044 |
| Protected answer keys | 4,044 |
| Available modules | 189 |
| Available language-stage combinations | 54 |
| Published lessons without a module mapping | 0 |
| Published lessons with fewer than three exercises | 0 |

The English course remains served through `LearningHub`, separately from the nine-language six-stage `CurriculumHub`. The current English snapshot contains 29 published lessons (23 Beginner and 6 Elementary), 87 exercises, and 12 published vocabulary entries.

### Exercise data-integrity work

A later audit repaired 129 malformed structured answer keys: 63 matching mappings and 66 sentence-order arrays. Additional repairs normalized legacy matching pairs, flattened sentence-order options, repaired Hindi sequence chunks, repaired a German listening distractor, and added a third exercise to 20 legacy lessons.

The administrator save RPC now validates matching-object and sentence-order-array shapes, option correspondence, and pair/chunk counts before accepting structured exercise content.

The recorded final target-language audit found zero missing answer keys, invalid structured JSON, invalid matching structures, invalid sentence-order structures, answer/option mismatches, blank prompts/answers/explanations, unsupported exercise types, duplicate MCQ/listening choices, or lessons with fewer than three exercises.

### Reliability work

The learner application now includes request-version or cancellation protection for course-dependent curriculum, vocabulary, analytics, and gamification loads. Failed refreshes preserve known progress where appropriate. Profile and preference saves, workspace loading, and authentication session restoration handle rejected requests and clear loading/saving states.

All 13 recorded pull requests have been merged into `main`. The latest recorded main-branch GitHub Actions run completed successfully.

### Verification boundaries

The database/content audits are not a substitute for complete authenticated browser testing. A comprehensive learner acceptance pass across all nine languages, six stages, and five exercise types remains pending. Native-speaker linguistic review is also pending. The CI workflow currently checks typechecking and production builds; it does not yet run a dedicated unit, integration, or end-to-end browser test suite. Production website deployment has not been performed as part of this work.
