# Phase 18A — Beginner curriculum expansion

## Goal

Increase beginner lesson depth consistently across all nine supported learning languages without changing the learner experience, exercise engine, progress model, XP rules, or language enrolment.

## Agreed release target

- Languages: French (fr), German (de), Spanish (es), Japanese (ja), Korean (ko), Tamil (ta), Hindi (hi), Simplified Chinese (zh), and Modern Standard Arabic (ar).
- Categories: vocabulary, grammar, sentence formation, pronunciation, reading comprehension, and everyday conversations.
- Target: three published beginner lessons per language/category.
- Current baseline: one published beginner lesson per language/category (54 total).
- Addition required: two new lessons per language/category (108 new lessons; 162 beginner lessons after completion).
- Each new lesson: 4–5 exercises, concise English teaching notes, target-language examples in the correct script, English translations, hints, and protected answer explanations.

## Content quality rules

1. Use contemporary, broadly understood language appropriate to beginner learners.
2. Avoid literal translations when they produce unnatural target-language phrasing.
3. Preserve native writing systems: kana before unnecessary kanji in Japanese; Hangul spacing in Korean; pinyin as support for Simplified Chinese; Modern Standard Arabic with correct RTL text; standard written Tamil; Devanagari for Hindi.
4. Keep explanations in English and target-language examples in the language being learned.
5. Use varied exercise formats already supported by the application: multiple choice, fill-in-the-blank, listening, matching, and sentence ordering. Select a format only when it fits the learning objective.
6. Keep expected answers and explanations in `private.lesson_exercise_answers`; never expose them in public lesson or exercise data.
7. Give every lesson a unique slug and category-local sort order. Do not modify existing lesson rows or learner progress.
8. Do not use generated placeholder translations or duplicate the same target-language sentence across unrelated lessons.

## Release and verification workflow

Deliver the curriculum in reviewable language batches. For each batch:
1. Create a versioned SQL migration with lesson content, exercises, hints, and protected answer keys.
2. Review SQL and content before applying it to the dedicated LinguaNest Supabase project.
3. Verify lesson counts, category coverage, exercise counts, unique positions, and answer-key coverage.
4. Pull the migration locally and run typecheck/build.
5. Browser-test each new lesson: render, hints, incorrect/correct answer, retry, completion, progress persistence, and XP idempotency.
6. Confirm Arabic RTL, Japanese kana, Korean spacing, Chinese pinyin, and Tamil/Hindi scripts as applicable.

## Scope exclusions

- No new exercise types or changes to the exercise engine.
- No changes to existing learner progress, attempts, XP ledger, streaks, or achievements.
- No paid text-to-speech provider; pronunciation remains dependent on browser/OS voice availability.
- No deployment.

## Stopping condition

Phase 18A is complete only when all nine languages have three published beginner lessons in each of the six categories (162 beginner lessons total), each new lesson has 4–5 exercises with protected answer keys, and the content and learner flows pass the acceptance checks above.
