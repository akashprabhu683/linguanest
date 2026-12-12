# English default learning course

## Scope and architecture

English is the permanent default learning course and is independent of the learner's one optional additional-language enrolment. Learners access the English Learning Hub when the selected course code is en. The nine additional languages use the structured Curriculum Hub.

English progress, exercise attempts, vocabulary reviews, analytics, XP, achievements, streak-related activity, and daily goals use the shared language-aware data model under language code en.

- English is available to every learner without an additional-language enrolment row.
- English does not count toward the one-additional-language selection limit.
- Learners can switch between English and their selected additional language.
- Previous enrolments and progress are retained when the additional language changes.
- Administrator lesson and vocabulary management includes English.
- English lessons are included in the curriculum mapping work while retaining the dedicated English learner experience.

## Learning coverage

English uses the six required learning categories:

1. Vocabulary
2. Grammar
3. Sentence formation
4. Pronunciation
5. Reading comprehension
6. Everyday conversations

The learner exercise engine supports multiple choice, fill in the blank, listening, matching, and sentence order. English has matching and sentence-order exercises in addition to its existing formats.

The vocabulary library includes English words with meanings, examples, pronunciation guidance, filters, and per-learner review status. English vocabulary review uses the same authenticated review flow and XP reward rules as the other supported languages, with explicit handling for English's implicit default access.

## Database and access model

English uses the shared language-aware tables rather than a separate English-only schema:

- public.languages
- public.lessons
- public.lesson_exercises
- public.lesson_progress
- public.lesson_attempts
- public.vocabulary_items
- public.vocabulary_progress
- analytics and gamification tables

Correct answers and explanations remain in private.lesson_exercise_answers. Authenticated exercise/review RPCs validate submissions and persist learner-specific progress.

## Verification completed

- [x] English is available independently of the additional-language selection.
- [x] English is excluded from the additional-language picker.
- [x] Dashboard and vocabulary access support English without an active additional-language row.
- [x] Matching and sentence-order exercise formats are included in English.
- [x] Protected answer keys were verified for the new English exercise records.
- [x] Automated typecheck, offline QA, and build checks passed in the relevant merged pull requests.
- [x] Phase 1 language selection and Phase 2 dashboard were manually tested by the user.

## Remaining acceptance

- [ ] Manually complete representative English lessons across all six categories and all five exercise formats.
- [ ] Verify incorrect answers, hints, retries, feedback, and completion persistence in the authenticated browser.
- [ ] Verify English progress and analytics independently of the additional language.
- [ ] Verify English vocabulary review status and XP, including same-day duplicate prevention.
- [ ] Verify English daily goals, challenges, streaks, and leaderboard context.
- [ ] Verify switching between English and the additional language does not lose either course's progress.
- [ ] Verify administrators can create, edit, publish, and unpublish English lessons and vocabulary.
- [ ] Complete responsive checks on authenticated English learner screens.

The Phase 6 Insights and Phase 7 gamification manual checks are still outstanding. A successful build or public-page browser smoke test is not evidence that these authenticated flows have been manually accepted.
