# Learning lessons, vocabulary, and exercises

## Curriculum structure

LinguaNest provides six learning categories: vocabulary, grammar, sentence formation, pronunciation, reading comprehension, and everyday conversations.

English uses the dedicated Learning Hub. The nine additional-language courses use the curriculum experience with six stages: Foundations, Words & Vocabulary, Grammar & Sentences, Reading & Writing, Communication, and Fluency & Mastery.

The published curriculum and its exact lesson counts are data-driven. Use the hosted database and current administrator curriculum tools for current counts; historical totals in old phase notes are snapshots, not guaranteed live counts.

## Exercise formats

The learner lesson flow supports five exercise formats:

- Multiple choice
- Fill in the blank
- Listening
- Matching pairs
- Sentence order

Lessons can contain multiple ordered exercises. Learners can view hints, submit answers, receive correct/incorrect feedback and explanations, retry incorrect answers, and continue through the lesson. Completion is persisted only after the lesson's exercise requirements have been satisfied.

Expected answers and explanations are protected in private.lesson_exercise_answers. Public exercise records contain learner-facing prompts, options, and hints. Authenticated RPCs validate submissions and write attempts/progress.

## Vocabulary practice

The vocabulary library supports search, meaning/category/level filters, flashcard reveal, pronunciation playback, and persistent Known / Practise again status. Review counts and status are stored per learner and vocabulary item. Admins can create, edit, publish/unpublish, and manage vocabulary content.

English is the default course and does not require an additional-language enrolment row. Access checks and review functions account for this rule. Other languages require the learner's active enrolment.

## Pronunciation support

Pronunciation uses the browser Web Speech API and installed operating-system/browser voices. Locale selection is defined for the supported languages. The application does not silently substitute an unrelated default voice. If the requested voice is missing or speech is unsupported, the learner receives an explanation and operating-system/browser setup guidance with a retry action.

Voice availability varies by device, browser, operating system, and installed language packs. LinguaNest does not use paid TTS providers or external speech API keys.

## Administration

Administrators can manage lessons, exercises, vocabulary, publication state, previews, and curriculum quality. Protected administrator operations verify trusted roles. Structural publishing checks do not guarantee native-speaker linguistic quality.

## Verification boundaries

- [x] Learner exercise engine supports all five formats.
- [x] Protected answer storage and authenticated answer evaluation are implemented.
- [x] English default-course access was corrected for vocabulary practice and English exercise formats.
- [x] Automated checks cover matching and sentence-order data handling.
- [x] Browser voice setup guidance and retry behavior are integrated into the learner flows.
- [ ] Comprehensive authenticated browser acceptance across all nine additional languages, all six curriculum stages, and all five exercise formats remains outstanding.
- [ ] Native-speaker review of translations, pronunciation guidance, pedagogy, and answer correctness remains outstanding.
- [ ] Arabic right-to-left rendering and script quality should receive dedicated linguistic/browser review.
