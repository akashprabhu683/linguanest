# Learner dashboard

## Dashboard overview

The authenticated learner dashboard is available after onboarding. It shows the default English course and the selected additional language, with a persistent control for changing the additional language.

The selected-language overview is calculated from persisted records and includes:

- Completed lessons and published lesson total.
- Overall lesson progress percentage.
- Learning streak.
- Total XP.
- Daily XP goal and today's progress.

The default daily XP goal is 30 XP. Learners can configure a per-language goal using the supported range in the gamification settings.

## Language behavior

English is available by default. The learner's selected additional language is independent of English. Switching course context reloads language-scoped dashboard data; it does not merge English and additional-language activity or delete previous progress.

## Data and security

The dashboard overview uses the authenticated get_dashboard_overview(p_language_code text) RPC. The function returns aggregates for the authenticated learner and requested language. English is supported as the implicit default course; an additional language requires the learner's active enrolment.

The function is SECURITY INVOKER and restricted to authenticated execution. The browser does not calculate authoritative XP, streak, completion, or goal values from local-only state.

## Verification record

- [x] Dashboard overview migration applied to the correct LinguaNest Supabase project.
- [x] RPC existence, SECURITY INVOKER behavior, and authenticated/anonymous execution privileges checked.
- [x] User manually refreshed and confirmed the dashboard worked after the schema-cache refresh.
- [ ] Recheck zero-activity, high-activity, and language-switch states with dedicated test accounts before public launch.
