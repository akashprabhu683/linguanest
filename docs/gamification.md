# Gamification

## XP reward rules

Rewards are written by protected database functions after the underlying learning action is validated.

| Verified activity | XP | Reward limit |
| --- | ---: | --- |
| First correct answer for an exercise | 10 | Once per learner, language, and exercise |
| First completion of a lesson | 25 bonus | Once per learner, language, and lesson |
| Vocabulary review | 2 | Once per learner, language, vocabulary item, and India-local calendar day |
| Completion of a daily challenge | 15 bonus | Once per learner, language, India-local date, and challenge |

Repeated incorrect attempts award no XP. Repeating a correct exercise or reviewing the same vocabulary item again on the same day does not generate duplicate rewards.

## Levels, goals, streaks, and achievements

- Level 1 starts at 0 XP; each additional 100 lifetime XP advances one level.
- Daily XP goal defaults to 30. Learners can choose 10–200 XP in increments of 10, separately for each learning language.
- Streaks use India-local calendar days (Asia/Kolkata) with at least one XP-earning activity.
- Achievements are derived from verified reward history, including XP milestones and a three-day consecutive learning streak.
- XP, levels, goals, achievements, and streaks are isolated by learner and language.

## Daily challenges

Three daily challenges are generated for each learner and language: complete one lesson, correctly answer five distinct exercises, and review five vocabulary items. Repeating the same exercise cannot inflate the distinct-exercise challenge count.

Challenge progress and completion rewards are calculated by protected database functions. The browser cannot submit arbitrary progress or claim rewards.

## Leaderboard

The weekly leaderboard is scoped to the selected language. It exposes weekly XP and anonymized learner labels, with the signed-in learner's own row identified. It does not disclose private profile details.

## Database and security

- public.gamification_xp_events is the append-only reward ledger.
- public.gamification_settings stores per-user/per-language daily goals.
- public.daily_challenge_progress stores challenge progress.
- Direct client writes to reward/progress records are restricted.
- Protected functions validate authentication and language access; internal XP writer functions are not executable by browser roles.
- Reward uniqueness is enforced through database indexes and transactional logic.

## Verification record

- [x] Gamification migration applied to the correct LinguaNest Supabase project.
- [x] Required RPCs exist and anonymous/public execution is denied.
- [x] Internal reward writer is not directly executable by browser roles.
- [x] Transactional tests checked duplicate exercise rewards, same-day vocabulary rewards, streak, daily goal, and achievements; test changes were rolled back.
- [x] Automated regression tests cover leaderboard privacy/scope, vocabulary XP, and distinct-exercise challenge counting.
- [ ] Manual verification of vocabulary XP, daily challenge progress, duplicate prevention, leaderboard rendering, and language switching remains outstanding.
