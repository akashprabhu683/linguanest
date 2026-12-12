import assert from 'node:assert/strict'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

const insightsUrl = pathToFileURL(
  path.join(repoRoot, 'apps/web/src/lib/learningInsights.ts'),
).href

const {
  MIN_SAMPLE_FOR_CONCLUSION,
  computeConsistencyMetrics,
  filterLearningActivityByLanguage,
  computeLanguageProgressSummary,
  analyzeExerciseStrengths,
  buildLearningHistory,
  generateActionableRecommendations,
} = await import(insightsUrl)

// 1. Empty data
const emptyConsistency = computeConsistencyMetrics([], [], '2026-12-09T12:00:00Z')
assert.equal(emptyConsistency.activeDaysCount, 0)
assert.equal(emptyConsistency.hasSufficientData, false)

const emptyStrengths = analyzeExerciseStrengths([], {})
assert.deepEqual(emptyStrengths.byType, [])
assert.equal(emptyStrengths.repeatedMistakeCount, 0)

// 2. Insufficient sample sizes (< MIN_SAMPLE_FOR_CONCLUSION)
const exercisesById = {
  'ex-mc-1': { id: 'ex-mc-1', lesson_id: 'l-fr-1', exercise_type: 'multiple_choice', prompt: 'Bonjour' },
  'ex-fb-1': { id: 'ex-fb-1', lesson_id: 'l-fr-1', exercise_type: 'fill_blank', prompt: 'Merci' },
  'ex-ls-1': { id: 'ex-ls-1', lesson_id: 'l-en-1', exercise_type: 'listening', prompt: 'Hello' },
}

const smallSample = [
  { exercise_id: 'ex-mc-1', is_correct: false, created_at: '2026-12-08T10:00:00Z' },
]
const smallStrengths = analyzeExerciseStrengths(smallSample, exercisesById)
assert.equal(smallStrengths.byType[0].status, 'insufficient_data', 'Single attempt must not be marked weak or strong')
assert.equal(smallStrengths.weakTypes.length, 0)

// 3. Repeated mistakes, weak/strong classification, and improving skills
const richAttempts = [
  // fill_blank: 4 attempts, 0 -> 0 -> 1 -> 1 (50% overall -> weak, but improving!)
  { exercise_id: 'ex-fb-1', is_correct: false, created_at: '2026-12-01T10:00:00Z' },
  { exercise_id: 'ex-fb-1', is_correct: false, created_at: '2026-12-02T10:00:00Z' },
  { exercise_id: 'ex-fb-1', is_correct: true, created_at: '2026-12-03T10:00:00Z' },
  { exercise_id: 'ex-fb-1', is_correct: true, created_at: '2026-12-04T10:00:00Z' },
  // multiple_choice: 3 attempts, all correct -> strong
  { exercise_id: 'ex-mc-1', is_correct: true, created_at: '2026-12-05T10:00:00Z' },
  { exercise_id: 'ex-mc-1', is_correct: true, created_at: '2026-12-06T10:00:00Z' },
  { exercise_id: 'ex-mc-1', is_correct: true, created_at: '2026-12-07T10:00:00Z' },
]

const richStrengths = analyzeExerciseStrengths(richAttempts, exercisesById)
assert.equal(richStrengths.repeatedMistakeCount, 1)
assert.deepEqual(richStrengths.strongTypes, ['multiple_choice'])
assert.deepEqual(richStrengths.weakTypes, ['fill_blank'])
assert.deepEqual(richStrengths.improvingTypes, ['fill_blank'])
assert.ok(MIN_SAMPLE_FOR_CONCLUSION === 3)

// 4. Consistency metrics
const consistency = computeConsistencyMetrics(richAttempts, [], '2026-12-09T12:00:00Z')
assert.equal(consistency.activeDaysCount, 7)
assert.equal(consistency.hasSufficientData, true)

// 5. Multiple languages with consistent denominators
const lessons = [
  { id: 'l-fr-1', title: 'French Greetings', language_code: 'fr', module_title: 'Basics', stage_code: 'A1' },
  { id: 'l-fr-2', title: 'French Numbers', language_code: 'fr', module_title: 'Basics', stage_code: 'A1' },
  { id: 'l-en-1', title: 'English Basics', language_code: 'en', module_title: 'Foundations', stage_code: 'Pre-A1' },
]
const lessonProgress = [
  { lesson_id: 'l-fr-1', completed: true, completed_at: '2026-12-07T11:00:00Z' },
]
const langSummaries = computeLanguageProgressSummary(
  [{ code: 'en', name: 'English' }, { code: 'fr', name: 'French' }],
  lessons,
  lessonProgress,
  richAttempts,
  exercisesById,
)
assert.equal(langSummaries[0].completionPercent, 0)
assert.equal(langSummaries[1].completedLessons, 1)
assert.equal(langSummaries[1].availableLessons, 2)
assert.equal(langSummaries[1].completionPercent, 50)
assert.equal(langSummaries[1].needsAttentionCount, 1)

// 6. Searchable learning history & actionable recommendations
const lessonsById = Object.fromEntries(lessons.map((l) => [l.id, l]))

const mixedAttempts = [
  ...richAttempts,
  { exercise_id: 'ex-ls-1', is_correct: true, created_at: '2026-12-08T10:00:00Z' },
]
const mixedProgress = [
  ...lessonProgress,
  { lesson_id: 'l-en-1', completed: true, completed_at: '2026-12-08T11:00:00Z' },
]
const frenchActivity = filterLearningActivityByLanguage('fr', mixedAttempts, mixedProgress, exercisesById, lessonsById)
const englishActivity = filterLearningActivityByLanguage('en', mixedAttempts, mixedProgress, exercisesById, lessonsById)
assert.equal(frenchActivity.attempts.length, 7, 'French consistency must include only French attempts')
assert.equal(frenchActivity.lessonProgress.length, 1, 'French consistency must include only French lesson progress')
assert.equal(englishActivity.attempts.length, 1, 'English consistency must include only English attempts')
assert.equal(englishActivity.lessonProgress.length, 1, 'English consistency must include only English lesson progress')
assert.equal(computeConsistencyMetrics(englishActivity.attempts, englishActivity.lessonProgress, '2026-12-09T12:00:00Z').activeDaysCount, 1)
assert.equal(computeConsistencyMetrics(frenchActivity.attempts, frenchActivity.lessonProgress, '2026-12-09T12:00:00Z').activeDaysCount, 7)

const insightsComponent = await readFile(path.join(repoRoot, 'apps/web/src/components/LearningInsights.tsx'), 'utf8')
assert.match(insightsComponent, /vocabulary_items!inner\(language_code\)/, 'Vocabulary recommendations must join the selected language')
assert.match(insightsComponent, /eq\('vocabulary_items\.language_code', languageCode\)/, 'Vocabulary recommendations must filter by the selected language')
assert.match(insightsComponent, /filterLearningActivityByLanguage\(languageCode, attempts, lessonProgress, exercisesById, lessonsById\)/, 'Consistency metrics must use selected-language activity')
const history = buildLearningHistory(richAttempts, lessonProgress, exercisesById, lessonsById, 'Merci')
assert.equal(history.length, 4)
assert.equal(history[0].href, '#learning-paths')

const recs = generateActionableRecommendations({
  languageSummary: langSummaries[1],
  strengths: richStrengths,
  learningVocabCount: 2,
})
assert.equal(recs.length, 4)

console.log('PASS: learning insights consistency, language summaries, strengths, history, and recommendations')
