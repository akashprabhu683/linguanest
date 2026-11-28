# Learner Dashboard — Phase 7

## Implemented
- Dashboard is shown after authentication and a successful additional-language enrolment.
- Reads the learner display name from `public.profiles`.
- Reads the active additional language from `public.user_languages` and its display details from `public.languages`.
- Shows English as the default language and the selected additional language.
- Allows the learner to change the additional language using the existing `switch_learning_language` RPC.
- Presents the six learning areas required by the SEAD specification: vocabulary, grammar, sentence formation, pronunciation, reading comprehension, and everyday conversations.
- Responsive dashboard layout with overview navigation and clear loading/error states.

## Deliberately not fabricated
The current database foundation does not yet contain lesson completion, quiz attempt, daily goal, activity history, streak, XP, or achievement records. The dashboard therefore labels these metrics as not yet configured or awaiting learning activity. It does not display invented percentages, streaks, points, or completed-lesson counts.

## Next implementation phases
1. Create structured language courses and lessons for English and the selected additional language.
2. Add learner lesson activity/completion records and quiz attempts.
3. Calculate completed lessons, daily/weekly performance, streak, XP, and progress from persisted records.
4. Add daily goal preferences and gamification features.
