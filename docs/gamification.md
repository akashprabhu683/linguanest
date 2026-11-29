# Phase 16 — Gamification

## Reward rules

All rewards are written by database functions after the underlying learning action has been validated. The browser cannot insert or update XP events directly.

| Verified activity | XP | Reward limit |
| --- | ---: | --- |
| First correct answer for an exercise | 10 | Once per learner, language and exercise |
| First completion of a lesson | 25 bonus | Once per learner, language and lesson |
| Vocabulary review | 2 | Once per learner, language, vocabulary item and India-local calendar day |

Repeated incorrect attempts award no XP. Repeating a correct exercise does not award additional exercise XP. Vocabulary review records continue to update, but repeated reviews of the same word on the same day do not award extra XP.

## Levels and achievements

- Level 1 starts at 0 XP; each additional 100 lifetime XP advances one level.
- Level progress resets within each 100 XP band.
- Achievements are derived from verified history: first XP, 100 XP, 500 XP, 1,000 XP, and a three-day consecutive learning streak. Once earned, an achievement stays unlocked even if the current streak later resets.
- Streaks count consecutive India-local calendar days with at least one XP-earning activity. A streak remains current through the rest day after the last qualifying activity; it resets after a missed full day.
- All XP, levels, achievements and streaks are isolated by user and learning language.

## Daily goal

- Default target: 30 XP.
- Learners can select 10–200 XP in increments of 10, separately for each active learning language.
- The daily target progress uses India-local calendar days (Asia/Kolkata).

## Database and security

- gamification_xp_events is the append-only reward ledger.
- gamification_settings stores each learner's language-specific goal.
- Both tables have RLS enabled and owner-only SELECT policies. Direct client writes are revoked.
- private.award_learning_xp is not executable by browser roles; it is called by protected learning RPCs.
- submit_lesson_exercise awards exercise and first-lesson completion XP after validating the protected answer key and active enrolment.
- review_vocabulary_item awards the daily vocabulary reward after validating publication and active enrolment.
- get_gamification_summary is SECURITY INVOKER and checks authentication and active language enrolment.
- update_daily_learning_goal checks authentication, active enrolment and the allowed 10–200 XP range.
- Partial unique indexes prevent duplicate exercise/lesson rewards and duplicate daily vocabulary rewards.

## Acceptance checklist

- [x] Migration deployed to the dedicated LinguaNest Supabase project.
- [x] Both new tables have RLS enabled and owner-only read policies.
- [x] Anonymous execution is denied for all new public RPCs.
- [x] Authenticated users cannot directly execute the internal XP writer.
- [x] Summary RPC returns a zero-state payload scoped to the active language.
- [x] Transactional test verified a correct exercise awards 10 XP only once when submitted twice.
- [x] Transactional test verified repeated same-day review of one vocabulary item awards 2 XP only once.
- [x] Transactional test verified streak, daily goal progress and first achievement derive from the reward ledger.
- [x] Local TypeScript typecheck passed for web and API; production builds passed for web and API.
- [x] Browser acceptance passed for the learner rewards dashboard, correct-answer XP, duplicate-reward prevention, first lesson completion bonus, same-day vocabulary XP limit, daily goal persistence after refresh, and per-language reward isolation.
- [x] Mobile layout verified at a 320px viewport.
- [x] Cross-user isolation checked as part of the acceptance run.

Transactional reward tests were rolled back; no synthetic XP or learning progress was retained in the live database.

## Daily challenges

- Three daily tasks are generated independently for each learner and learning language: complete one lesson, answer five exercises correctly, and review five vocabulary items.
- Each completed task awards 15 bonus XP. Challenge completion and reward events are unique per learner, language, India-local date and challenge.
- Progress is calculated from completed lesson records, correct exercise attempts and vocabulary review timestamps. The browser cannot submit progress or claim rewards.
- The `get_daily_challenges` RPC verifies authentication and active additional-language enrolment (English remains available by default), calculates the current Asia/Kolkata date, updates progress and writes completion rewards through the private XP ledger function.
- `daily_challenge_progress` has RLS enabled and owner-only SELECT access. Browser roles have no direct write privileges. The RPC is SECURITY DEFINER because it performs server-verified writes; it explicitly checks `auth.uid()` and language access.
- The learner rewards dashboard refreshes challenge progress alongside the XP summary after learning activity and displays progress, completion and reward amounts.
