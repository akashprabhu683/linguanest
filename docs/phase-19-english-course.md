# English default learning course

## Scope and architecture

English is the permanent default learning course and is independent of the learner's one optional additional-language enrolment. The learner workspace uses the English `LearningHub` experience for English and the structured `CurriculumHub` for the nine additional-language courses.

English course progress, exercise attempts, vocabulary reviews, analytics, XP, achievements, streak-related activity, and daily goals use the existing per-language data model under language code `en`.

- Existing users were backfilled with an active English course record.
- New accounts receive English through the auth-user trigger.
- English does not count toward the one-additional-language enrolment limit.
- Learners can switch between English and their selected additional language.
- Administrator lesson and vocabulary management includes English.

## Current hosted database snapshot

Verified against the hosted Supabase database on 7 December 2026:

| Metric | Current value |
|---|---:|
| Published English lessons | 29 |
| Beginner lessons | 23 |
| Elementary lessons | 6 |
| Exercises | 87 |
| Published vocabulary entries | 12 |

All 87 English exercises have corresponding protected answer-key records in the database.

The English course is still delivered through `LearningHub`; it is not represented as a fully available six-stage curriculum map. The six-stage curriculum availability figures in the project README refer to the nine additional target languages.

## Database and access model

English uses the shared language-aware tables rather than a separate English-only schema:

- `public.languages`
- `public.user_languages`
- `public.lessons`
- `public.lesson_exercises`
- `public.lesson_progress`
- `public.lesson_attempts`
- `public.vocabulary_items`
- `public.vocabulary_progress`
- Analytics and gamification tables

Correct answers and explanations remain in `private.lesson_exercise_answers`. The authenticated `submit_lesson_exercise` RPC evaluates submissions and returns feedback, completion counts, lesson-completion state, and the expected answer for feedback display.

## Verification completed

- Hosted database contains the English language catalogue entry.
- English is available as the default course independently of the additional-language selection.
- The current hosted snapshot contains 29 published lessons, 87 exercises, and 12 published vocabulary entries.
- The exercise-answer integrity audit found no missing protected answer keys across the 4,044 published target-language exercises; English is maintained separately in the same answer-storage model.
- The application uses the English LearningHub when the selected course code is `en`.

## Acceptance still required

- [ ] Sign in as a learner and open English lessons from all six learning categories.
- [ ] Complete exercises, including incorrect answers, hints, retries, and completion persistence.
- [ ] Verify English progress and analytics update independently of the additional language.
- [ ] Review English vocabulary and confirm progress and XP persist.
- [ ] Verify daily goal, XP, streak-related activity, and achievements for English.
- [ ] Switch between English and the additional language; confirm neither course's progress is lost.
- [ ] Verify the additional-language picker does not list English.
- [ ] Verify administrators can create, edit, publish, and unpublish English lessons and vocabulary.
- [ ] Verify responsive behavior at mobile and tablet widths.

A comprehensive authenticated browser acceptance pass remains outstanding. Website deployment remains a separate approval-gated task.
