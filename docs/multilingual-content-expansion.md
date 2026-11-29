# Multilingual content expansion — Phase 9

## Goal

Expand the existing beginner learning experience beyond French without creating separate lesson systems or changing the learner's one-active-language enrolment model.

The interface remains in English. Lesson explanations and translations are in English, while target-language words, sentences, and reading passages use their proper native writing systems.

## Existing foundation

The current schema supports language-specific content through `lessons.language_code`. The six shared learning categories are Vocabulary, Grammar, Sentence formation, Pronunciation, Reading comprehension, and Everyday conversations.

Lesson explanations and examples are stored in `lessons.content` JSON. Exercises and protected answer keys are stored separately. Learner progress is keyed by user and lesson, so progress remains distinct across languages. No schema migration is required just to add lessons for another supported language.

## Content release standard

Each language's first beginner release contains six published lessons, one per category. Every lesson includes:
- A clear beginner learning objective and concise English explanation.
- Target-language examples in the correct script, with accurate English translations.
- A short practical context rather than isolated vocabulary alone.
- One exercise linked to the lesson, with its expected answer and explanation kept in the private answer table.
- Consistent beginner difficulty and terminology across the six categories.

The initial release reuses the currently supported exercise types: multiple choice, fill in the blank, and listening. More exercise types belong to quiz-engine work, not to a content-only release.

## Language sequence and status

| Order | Language | Code | Content convention | Status |
|---|---|---|---|---|
| Existing | French | fr | Standard contemporary French | Browser-verified |
| 1 | German | de | Standard German | Browser-verified |
| 2 | Spanish | es | Broadly understood beginner Spanish; note regional pronunciation where relevant | Browser-verified |
| 3 | Japanese | ja | Japanese scripts; introduce kana before relying on kanji | Browser-verified |
| 4 | Korean | ko | Hangul; explain spacing and basic sentence order | Expanded; browser acceptance pending |
| 5 | Tamil | ta | Modern standard written Tamil with spoken-use notes where helpful | Seeded; browser acceptance pending |
| 6 | Hindi | hi | Devanagari script; standard contemporary Hindi | Seeded; browser acceptance pending |
| 7 | Chinese | zh | Simplified Chinese characters; include pinyin as pronunciation support | Seeded; browser acceptance pending |
| 8 | Arabic | ar | Modern Standard Arabic; right-to-left text presentation | Seeded; browser acceptance pending |

Romanisation is supplementary, not a replacement for the target language's writing system. Chinese pinyin and Japanese/Korean pronunciation notes may be included where pedagogically useful. Arabic examples must preserve right-to-left text correctly.

## Technical approach

1. Add content through versioned SQL migrations, not manual dashboard edits.
2. Keep answer keys in `private.lesson_exercise_answers`; never expose correct answers in browser-readable lesson or exercise rows.
3. Use the existing lesson and progress RPCs and preserve their authenticated-user and active-enrolment checks.
4. Use the existing language-code-to-BCP-47 speech locale mapping. If the browser has no suitable speech voice, show a clear unavailable state rather than implying audio played.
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

Deliver one language batch at a time. After each batch, run the existing typecheck/build and perform the acceptance checks before starting the next language.

All nine languages now have six published lessons and multiple hint-supported, selectable-answer exercises per lesson. The learner confirmed that all nine beginner language packs and the expanded multi-question Learning Hub work in the browser, including hints, answer options, retries, and progress persistence.

## Phase 10 — elementary content expansion

The next curriculum layer adds elementary lessons while preserving the same six shared categories and the existing lesson/exercise/progress architecture. French and German are the first elementary batches. Each contains six lessons, one per category, with three questions per lesson. French topics cover food shopping, regular -er verbs, daily routines, liaison, weekday reading, and asking for directions. German topics cover travel, modal verbs, making plans, vowel length, weekend reading, and a doctor visit. Local browser acceptance is pending before expanding elementary content to the other seven languages.

## Explicitly outside this content batch

- Admin content-management interface.
- Additional quiz formats such as matching, sentence ordering, and free-form speaking assessment.
- Streaks, points, daily goals, certificates, or leaderboards.
- Automated translation or generated audio pipelines.

These remain separate product work and should not be mixed into the initial multilingual content release.

### Phase 10 update — Spanish and Japanese elementary packs

Spanish and Japanese elementary packs have now been seeded and applied to hosted Supabase. Each adds six lessons (one per shared category) and three questions per lesson. Spanish covers travel/transport, ser and estar, invitations, word stress, a weekend message, and hotel check-in. Japanese covers travel/transport, て-form requests, invitations, long vowels and small っ, a weekend message, and hotel check-in.

The hosted database now contains 78 published lessons, 204 exercises, and 204 protected answer keys. French, German, Spanish, and Japanese each have six elementary lessons. Local typecheck/build and browser acceptance for the elementary packs are still pending; do not treat the packs as browser-verified until checked locally.


### Phase 10 completion — all nine elementary language packs

All nine supported languages now have an elementary pack with six lessons (one per shared category) and three multiple-choice exercises per lesson. The final batch covers Korean, Tamil, Hindi, Simplified Chinese, and Modern Standard Arabic. The content uses each language's native script; Chinese includes pinyin support, Arabic content is intended to render right-to-left, and Tamil/Hindi/Korean pronunciation topics focus on language-specific sound patterns.

Final hosted database verification: **108 published lessons, 294 exercises, and 294 protected answer keys**. Each of the nine languages has six beginner lessons and six elementary lessons. Every language/level pack has all six categories. The final migration is `20261128184800_remaining_elementary_language_packs.sql`.

The hosted content deployment is complete. Local typecheck/build and browser acceptance for elementary lessons remain pending; this is not a claim that all elementary lessons have been browser-tested.


## Phase 18A — French beginner expansion

French now has three published beginner lessons in each of the six shared categories. Twelve additional lessons cover food and drinks, family, French articles, avoir and age, daily routines, place expressions, nasal vowels, final consonants and liaison, daily schedules, short messages, market shopping, and asking for directions.

Each new lesson contains four exercises, with a mix of multiple choice, fill in the blank, listening, matching, and sentence ordering. Every exercise has a learner hint and a protected expected answer/explanation. The hosted database was verified to contain 18 published French beginner lessons across six categories, including 48 new exercises and 48 protected answer keys. Existing lesson records and learner history were not modified.

The database deployment is complete. Local typecheck/build and French learner/admin browser acceptance remain pending.


## Phase 18B — German beginner expansion

German now has three published beginner lessons in each of the six shared categories. Twelve additional lessons cover food and drinks, family members, definite articles, the verb haben, daily routines, preferences, the German ch sound, ie/ei and umlaut vowels, reading a timetable, reading a short message, ordering at a café, and asking for directions.

Each new lesson contains four exercises with hints and protected expected answers/explanations. Exercise formats include multiple choice, fill in the blank, listening, matching, and sentence ordering. The hosted database was verified to contain 18 published German beginner lessons across six categories, including 48 new exercises and 48 protected answer keys. Existing lesson records and learner history were not modified.

The database deployment is complete. Local typecheck/build and German learner/admin browser acceptance remain pending.


## Phase 18 — beginner curriculum expansion

The Phase 18 target is three published Beginner lessons in each of the six shared learning categories for every supported language: 18 Beginner lessons per language. French and German were expanded and browser-accepted. The remaining seven language batches have been added and deployed to the dedicated LinguaNest Supabase project:

| Language | New lessons | New exercises | Migration |
|---|---:|---:|---|
| Spanish | 12 | 48 | `20261129130000_spanish_beginner_content_expansion.sql` |
| Japanese | 12 | 48 | `20261129140100_japanese_beginner_content_expansion.sql` |
| Korean | 12 | 48 | `20261129140200_korean_beginner_content_expansion.sql` |
| Tamil | 12 | 48 | `20261129140300_tamil_beginner_content_expansion.sql` |
| Hindi | 12 | 48 | `20261129140400_hindi_beginner_content_expansion.sql` |
| Simplified Chinese | 12 | 48 | `20261129140500_chinese_beginner_content_expansion.sql` |
| Modern Standard Arabic | 12 | 48 | `20261129140600_arabic_beginner_content_expansion.sql` |

Each new lesson includes native-script examples, English meanings, four exercises, hints, and protected answer/explanation records. Exercise formats include multiple choice, fill in the blank, listening and matching. Existing content and learner history were preserved.

Hosted database verification confirms all nine languages have 18 published Beginner lessons. French, German, Spanish, Japanese and Korean have 60 Beginner exercises/answer keys per language; Tamil, Hindi, Simplified Chinese and Arabic have 66 because their original starter lessons had three exercises each. All published Beginner exercises have hints and protected answers.

The database content work for Phase 18 is complete. The seven newly expanded language batches still require local typecheck/build and learner/admin browser acceptance. Do not treat the entire Phase 18 as browser-accepted until those checks are complete.
