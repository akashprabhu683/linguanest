# Multilingual content expansion — Phase 9

## Goal

Expand the existing beginner learning experience beyond French without creating separate lesson systems or changing the learner's one-active-language enrolment model.

The interface remains in English. Lesson explanations and translations are in English, while target-language words, sentences, and reading passages use their proper native writing systems.

## Existing foundation

The current schema already supports language-specific content through `lessons.language_code`. The six shared learning categories are:

1. Vocabulary
2. Grammar
3. Sentence formation
4. Pronunciation
5. Reading comprehension
6. Everyday conversations

Lesson explanations and examples are stored in `lessons.content` JSON. Exercises and protected answer keys are stored separately. Learner progress is keyed by user and lesson, so progress remains distinct across languages.

No schema migration is required just to add lessons for another supported language.

## Content release standard

Each language's first beginner release will contain six published lessons, one per category. Every lesson must include:

- A clear beginner learning objective and concise English explanation.
- Target-language examples in the correct script, with accurate English translations.
- A short practical context rather than isolated vocabulary alone.
- One exercise linked to the lesson, with its expected answer and explanation kept in the private answer table.
- Consistent beginner difficulty and terminology across the six categories.

The initial release reuses the currently supported exercise types: multiple choice, fill in the blank, and listening. More exercise types belong to the quiz-engine work, not to a content-only release.

## Language sequence and conventions

French is the existing first release. The remaining content batches will follow the current language catalogue order:

| Batch | Language | Code | Content convention |
|---|---|---|---|
| 1 | German | de | Standard German |
| 2 | Spanish | es | Neutral beginner Spanish; use broadly understood forms |
| 3 | Japanese | ja | Japanese scripts; introduce kana before relying on kanji |
| 4 | Korean | ko | Hangul; explain spacing and basic sentence order |
| 5 | Tamil | ta | Modern standard written Tamil with spoken-use notes where helpful |
| 6 | Hindi | hi | Devanagari script; standard contemporary Hindi |
| 7 | Chinese | zh | Simplified Chinese characters; include pinyin as pronunciation support |
| 8 | Arabic | ar | Modern Standard Arabic; right-to-left text presentation |

Romanisation is supplementary, not a replacement for the target language's writing system. Chinese pinyin and Japanese/Korean pronunciation notes may be included where pedagogically useful. Arabic examples must preserve right-to-left text correctly.

## Technical work required during expansion

1. Add content through versioned SQL migrations, not manual dashboard edits.
2. Keep answer keys in `private.lesson_exercise_answers`; never expose correct answers in browser-readable lesson or exercise rows.
3. Use the existing lesson and progress RPCs and preserve their authenticated-user and active-enrolment checks.
4. Replace the French-only speech locale with a language-code-to-BCP-47 locale mapping. If the browser has no suitable speech voice, show a clear unsupported/unavailable state rather than implying audio played.
5. Keep lesson text data-driven; avoid language-specific copies of the React learning hub.
6. Do not mark a language as content-complete until all six categories and their exercises are published and checked.

## Acceptance criteria for each language batch

- The learner can select the language and sees exactly that language's published lessons.
- All six categories contain one beginner starter lesson.
- Native script, examples, and English translations render correctly.
- Correct and incorrect answers are evaluated as expected.
- The listening/pronunciation control uses the mapped locale when a compatible browser voice exists and degrades clearly when it does not.
- Completing a lesson saves progress for that language without changing progress in another language.
- Existing French lessons and progress continue to work.

## Delivery order and stopping rule

Deliver one language batch at a time, beginning with German. After each batch, run the existing typecheck/build and perform the acceptance checks above before starting the next language.

The first Phase 9 stopping point is a complete, verified German beginner starter pack. Do not add all remaining languages in one unreviewed migration.

## Explicitly outside this content batch

- Admin content-management interface.
- Additional quiz formats such as matching, sentence ordering, and free-form speaking assessment.
- Streaks, points, daily goals, certificates, or leaderboards.
- Automated translation or generated audio pipelines.

These remain separate product work and should not be mixed into the initial multilingual content release.
