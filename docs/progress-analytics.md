# Learning progress and analytics

## Learner-facing scope

Analytics are scoped to the selected learning language. Switching languages reloads that language's records; English and the additional language are not combined.

The analytics experience includes:

- Lesson completion: completed published lessons divided by the published lesson count for the selected language.
- Exercise accuracy: correct submissions divided by recorded submissions, including incorrect attempts and retries. With no attempts, accuracy is unavailable rather than a misleading 0%.
- Practice attempts and category-level activity/accuracy across the six learning categories.
- Vocabulary review and known-word status.
- Daily activity and weekly activity, with Monday as the week start.
- A 26-week activity calendar.
- Learning insights and recommendations based on the selected language's records.

Daily and weekly activity counts represent exercise submissions plus lesson completions. Vocabulary review aggregates are displayed separately where the underlying data stores item-level review counters rather than individual review events.

## Database and security

The analytics RPC returns aggregate data for the authenticated learner. It validates the requested language and uses RLS-protected learner records. It does not expose submitted answer contents or protected answer keys.

Learning insights filter lesson attempts and lesson progress through the selected language's lessons. Vocabulary review queries are also filtered by the selected language. This prevents cross-language activity from affecting consistency or review recommendations.

## Verification record

- [x] Analytics RPC security was inspected: SECURITY INVOKER, authenticated execution allowed, anonymous/public execution denied.
- [x] Automated regression tests cover selected-language filtering for learning activity and vocabulary review counts.
- [x] PR #69 merged with language-scoped insight fixes.
- [ ] Manual learner verification of English versus the additional-language Insights pages remains outstanding.
- [ ] Recheck cross-user isolation and empty-activity states with dedicated test accounts before public launch.

## Interpretation

Progress percentages and accuracy are derived from stored learning records. They are not language-proficiency certifications. The activity calendar and charts describe recorded application activity, not independent evidence of fluency.
