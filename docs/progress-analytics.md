# Progress analytics — Phase 15

## Learner-facing scope

Analytics are scoped to the authenticated learner's currently active learning language. Switching languages reloads the analytics for that language; records from different languages are not combined.

The learner dashboard provides:

- **Lesson completion:** completed published lessons divided by the published lesson count for the active language.
- **Quiz accuracy:** correct exercise submissions divided by all recorded submissions. Incorrect attempts and retries are included in the denominator. When there are no attempts, accuracy is shown as unavailable rather than 0%.
- **Practice attempts:** total recorded exercise submissions for the active language.
- **Vocabulary knowledge:** reviewed vocabulary items and items currently marked as known, plus the cumulative review counter.
- **Category performance:** attempt count and accuracy for each of the six learning categories. Categories without attempts remain visible as not yet practised.
- **Daily activity:** the previous seven local calendar days, including exercise submissions and lesson completions.
- **Weekly activity:** the current calendar week and previous three weeks, using Monday as the week start.

Daily and weekly activity counts represent lesson exercise submissions plus lesson completions. Vocabulary review history is currently stored as per-item aggregate counters and the latest review timestamp, not as individual review events, so it is summarized separately and is not included in the activity charts.

## Database and security

- Migration: `20261129100000_progress_analytics.sql`.
- RPC: `public.get_learning_analytics(p_language_code text, p_timezone text)`.
- The function uses `SECURITY INVOKER`, an empty search path, and the existing RLS policies on learner-owned progress and attempt records.
- The function requires an authenticated user and verifies that the requested language is the user's active enrolment.
- The browser supplies its IANA time-zone identifier. The database validates it against `pg_timezone_names` before building daily and weekly buckets.
- Execute permission is granted to `authenticated`; `anon` and `PUBLIC` cannot execute it.
- The function returns aggregate JSON only; it does not expose submitted answer contents or protected answer keys.

## Acceptance checklist

1. Sign in as a learner with an active language and verify the analytics section loads.
2. Complete at least one exercise correctly and one incorrectly; verify attempts and accuracy update.
3. Complete a lesson; verify completed lessons and completion percentage update.
4. Practise exercises in at least two categories; verify category counts and accuracy remain separate.
5. Verify the daily activity bucket changes after a submission and the weekly total includes it.
6. Switch to another learning language; verify the numbers change to that language's records and do not include the previous language.
7. Sign in as a second learner; verify the first learner's metrics are not visible.
8. Verify a learner with no activity sees zero counts and an unavailable accuracy value, without a false 0% score.
9. Verify the dashboard remains usable on a narrow mobile viewport.

Local typecheck, production build, and learner browser acceptance are required before marking Phase 15 complete.
