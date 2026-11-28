# Learning lessons — Phase 8

## Delivered

- Six learning categories are stored in public.learning_categories.
- Published lessons are stored by language and category in public.lessons.
- Lesson explanations and examples are structured JSON content.
- Exercises are stored separately from lesson content and currently support multiple choice, fill-in-the-blank, and listening practice.
- Learner progress is stored per authenticated user and lesson.
- Every exercise submission is recorded in public.lesson_attempts.
- A lesson is marked completed after the learner answers every exercise in that lesson correctly at least once.
- The React learning hub displays category cards, lesson lists, lesson content, exercises, feedback, and saved completion state.
- The listening exercise uses the browser Web Speech API for pronunciation playback where a matching language voice is installed. Locale mapping is defined for all nine supported languages; unsupported browser voices are reported clearly rather than silently using the wrong language.

## Initial content coverage

The first published content pack is French beginner level. It contains one lesson in each required learning area:

1. Vocabulary — Greetings and goodbyes
2. Grammar — Introducing the verb être
3. Sentence formation — Say your name
4. Pronunciation — Pronouncing bonjour
5. Reading comprehension — A short introduction
6. Everyday conversations — At the café

The second published content pack is German beginner level. It contains one lesson in each required learning area:

1. Vocabulary — Greetings and goodbyes
2. Grammar — Introducing the verb sein
3. Sentence formation — Introduce yourself
4. Pronunciation — Pronouncing danke
5. Reading comprehension — A short introduction
6. Everyday conversations — At the bakery

The remaining seven supported language catalogues remain available for enrolment, but published lesson content has not yet been authored for them. The learning hub shows a clear empty state rather than inventing lesson data.

## Database and access model

Migration: 20261128091342_learning_content_and_progress.sql

Public tables:
- learning_categories
- lessons
- lesson_exercises
- lesson_progress
- lesson_attempts

RLS is enabled on every new public table. Authenticated learners can read published content and only their own progress/attempt records. Browser roles have no direct INSERT or UPDATE privileges on progress or attempt records.

Correct answers and explanations used for evaluation are stored in private.lesson_exercise_answers, not in the public lesson/exercise response. The start_lesson and submit_lesson_exercise RPCs:
- require an authenticated user via auth.uid();
- verify that the lesson is published;
- verify that the learner is actively enrolled in that lesson's language;
- write progress and attempt records for the authenticated user only;
- use a fixed empty search_path;
- are executable by authenticated, not anon or PUBLIC.

These two narrowly scoped RPCs intentionally use SECURITY DEFINER because the browser must not be able to read answer keys or directly write completion records. Supabase Security Advisor reports these functions as warnings because authenticated users can execute them; the function-level checks and grants are the intended security boundary. The private answer table is not exposed to the Data API.

## Local acceptance checklist

- [ ] Pull the latest main branch.
- [ ] Run npm run typecheck.
- [ ] Run npm run build.
- [ ] Sign in with an account actively enrolled in French.
- [ ] Confirm all six learning categories and their starter lessons appear.
- [ ] Open a lesson and confirm its explanations and examples render.
- [ ] Submit an incorrect answer and confirm it is not marked complete.
- [ ] Submit the correct answer and confirm feedback is shown.
- [ ] Return to the learning hub and confirm completion persists after refresh.
- [ ] Switch to another language and confirm French lessons are not shown as that language's content.

## Phase 8 stopping condition

A signed-in learner can browse the six learning areas, open a published lesson, study its content, submit an exercise, receive evaluated feedback, and see completion saved to their own account. Local typecheck/build and browser acceptance remain pending until confirmed by the project owner.
