# Learning lessons — Phase 8 and multilingual content

## Delivered learning system

- Six learning categories are stored in public.learning_categories.
- Published lessons are stored by language and category in public.lessons.
- Lesson explanations and examples are structured JSON content.
- Exercises are stored separately from lesson content and currently support multiple choice, fill-in-the-blank, and listening practice.
- Learner progress is stored per authenticated user and lesson.
- Every exercise submission is recorded in public.lesson_attempts.
- A lesson is marked completed after the learner answers every exercise in that lesson correctly at least once.
- The React learning hub displays category cards, lesson lists, lesson content, exercises, feedback, and saved completion state.
- The listening exercise uses the browser Web Speech API for pronunciation playback where a matching language voice is installed. Locale mapping is defined for all nine supported languages; unsupported browser voices are reported clearly rather than silently using the wrong language.

## Published content coverage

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

### Korean — seeded; browser acceptance pending
1. Vocabulary — Greetings and goodbyes
2. Grammar — Using 은/는 and 입니다
3. Sentence formation — Introduce yourself
4. Pronunciation — Pronouncing 감사합니다
5. Reading comprehension — A short introduction
6. Everyday conversations — At the café

Tamil, Hindi, Chinese, and Arabic remain available for enrolment, but their published lesson packs have not yet been authored. The learning hub shows a clear empty state rather than inventing lesson data.

## Database and access model

Migration: `20261128091342_learning_content_and_progress.sql`

Language content migrations:
- `20261128150000_german_beginner_content.sql`
- `20261128151500_spanish_beginner_content.sql`
- `20261128153000_japanese_beginner_content.sql`
- `20261128154500_korean_beginner_content.sql`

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

## Phase 8 stopping condition

A signed-in learner can browse the six learning areas, open a published lesson, study its content, submit an exercise, receive evaluated feedback, and see completion saved to their own account. French has passed local typecheck/build and browser acceptance.
