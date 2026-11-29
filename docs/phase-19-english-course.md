# Phase 19A — English default learning course

## Scope delivered

English is now a permanent default learning course, independent of the one optional additional language.

- 18 published Beginner lessons: three per each of the six learning categories.
- 6 published Elementary lessons: one per category.
- 72 exercises with protected answer keys.
- 12 published English vocabulary entries.
- English course progress, exercise attempts, vocabulary reviews, analytics, XP, achievements, streaks, and daily goals use the existing per-language data model under language code `en`.
- Existing users were backfilled with an active English course record. New accounts receive English through the auth-user trigger.
- The single active additional-language rule remains in place. English does not count toward that limit.
- Learners can switch between English and their selected additional language in the dashboard.
- Admin lesson and vocabulary management includes English.

## Database migrations

- `20261129100005_english_learning_course.sql`
- `20261129100006_english_course_access.sql`

## Hosted database verification

Verified after migration:
- English language catalogue row: 1
- Existing auth users: 2; active English course records: 2
- Active additional-language enrolments: 1; users with multiple active additional languages: 0
- Published Beginner lessons: 18
- Published Elementary lessons: 6
- Exercises: 72
- Protected answer keys: 72
- Published vocabulary entries: 12

## Acceptance still required

- [ ] Local `npm run typecheck`
- [ ] Local `npm run build`
- [ ] Sign in as a learner and open English lessons from all six categories.
- [ ] Complete exercises, including incorrect answer, hint, retry, and completion persistence.
- [ ] Verify English progress and analytics update independently of the additional language.
- [ ] Review English vocabulary and confirm progress/XP persist.
- [ ] Verify daily goal, XP, level, streak and achievements for English.
- [ ] Switch between English and the additional language; confirm neither course's progress is lost.
- [ ] Verify the additional-language picker does not list English.
- [ ] Verify admin can create/edit/publish English lessons and vocabulary.
- [ ] Verify the app remains responsive at mobile and tablet widths.

Website deployment is not part of this phase and remains approval-gated.
