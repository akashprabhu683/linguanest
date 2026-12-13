import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

const qualityUrl = pathToFileURL(
  path.join(repoRoot, 'apps/web/src/lib/curriculumQuality.ts'),
).href

const {
  SUPPORTED_LANGUAGES,
  auditLessonQuality,
  computeCurriculumCoverage,
  analyzeExerciseCoverage,
  generateAdminRecommendations,
} = await import(qualityUrl)

// 1. Empty curriculum
const emptyCoverage = computeCurriculumCoverage([], [], SUPPORTED_LANGUAGES)
assert.equal(emptyCoverage.length, 10, 'Should report all 10 supported languages')
assert.equal(emptyCoverage[0].totalLessons, 0)
assert.equal(emptyCoverage[0].avgStructuralScore, null)

const emptyExercises = analyzeExerciseCoverage([])
assert.equal(emptyExercises.totalExercises, 0)

// 2. Insufficient data
const insufficientAudit = auditLessonQuality({
  id: 'l-empty',
  language_code: 'fr',
  category_code: 'vocabulary',
  level: 'beginner',
  title: 'Empty Draft',
  summary: '',
  is_published: false,
  content: {},
  exercises: [],
})
assert.equal(insufficientAudit.severity, 'Insufficient Data')
assert.equal(insufficientAudit.score, null)

// 3. Malformed blocks & missing exercises -> Critical
const malformedAudit = auditLessonQuality({
  id: 'l-malformed',
  language_code: 'fr',
  category_code: 'grammar',
  level: 'beginner',
  stage_code: 'A1',
  title: 'Malformed Lesson',
  summary: 'Learn basic French articles.',
  is_published: false,
  content: { sections: [{ heading: '', body: '' }] },
  exercises: [],
})
assert.equal(malformedAudit.severity, 'Critical')
assert.equal(malformedAudit.hasMalformedBlocks, true)

// 4. Duplicate prompts & repetitive exercises
const duplicateLesson = {
  id: 'l-dup',
  language_code: 'de',
  category_code: 'vocabulary',
  level: 'beginner',
  stage_code: 'A1',
  title: 'German Duplicates',
  summary: 'Practice common German greetings.',
  is_published: true,
  content: {
    sections: [
      { heading: 'Intro', body: 'Guten Tag is used during the day in German.' },
    ],
  },
  exercises: [
    { exercise_type: 'multiple_choice', prompt: 'Select hello' },
    { exercise_type: 'multiple_choice', prompt: 'Select hello' },
    { exercise_type: 'multiple_choice', prompt: 'Select bye' },
    ...Array.from({ length: 20 }, (_, index) => ({
      exercise_type: 'multiple_choice',
      prompt: `Extra practice question ${index + 1}`,
    })),
  ],
}
const dupAudit = auditLessonQuality(duplicateLesson)
assert.equal(dupAudit.hasDuplicateContent, true)
assert.equal(dupAudit.hasRepetitiveExercises, true)
assert.equal(dupAudit.severity, 'Needs Improvement')

// 5. Structurally complete lesson
const completeLesson = {
  id: 'l-ok',
  language_code: 'es',
  category_code: 'vocabulary',
  level: 'beginner',
  stage_code: 'Pre-A1',
  title: 'Spanish Vowels',
  summary: 'Learn the five main Spanish vowel sounds.',
  is_published: true,
  content: {
    sections: [
      { heading: 'Overview', body: 'Spanish has five pure vowel sounds: a, e, i, o, u.' },
    ],
  },
  exercises: [
    { exercise_type: 'multiple_choice', prompt: 'Which is a vowel?' },
    { exercise_type: 'listening', prompt: 'Listen to a' },
    { exercise_type: 'fill_blank', prompt: 'Complete the vowel sequence.' },
    { exercise_type: 'matching', prompt: 'Match each vowel to its sound.' },
    { exercise_type: 'sentence_order', prompt: 'Arrange the example sentence.' },
  ],
}
const okAudit = auditLessonQuality(completeLesson)
assert.equal(okAudit.severity, 'Structurally Complete')
assert.equal(okAudit.score, 100)
assert.equal(okAudit.checks.find((check) => check.checkId === 'minimum_exercise_count')?.passed, true)

// A lesson with fewer than five exercises remains valid but receives a quality warning.
const lowQuestionAudit = auditLessonQuality({
  ...completeLesson,
  id: 'l-low-question-count',
  exercises: completeLesson.exercises.slice(0, 2),
})
assert.equal(lowQuestionAudit.severity, 'Needs Improvement')
assert.equal(lowQuestionAudit.checks.find((check) => check.checkId === 'minimum_exercise_count')?.passed, false)

// 6. Coverage, exercise distribution & recommendations
const allLessons = [
  {
    id: 'l-malformed',
    language_code: 'fr',
    category_code: 'grammar',
    level: 'beginner',
    stage_code: 'A1',
    title: 'Malformed Lesson',
    summary: 'Learn basic French articles.',
    is_published: false,
    content: { sections: [{ heading: '', body: '' }] },
    exercises: [],
  },
  duplicateLesson,
  completeLesson,
]
const audits = [malformedAudit, dupAudit, okAudit]
const coverage = computeCurriculumCoverage(allLessons, audits, SUPPORTED_LANGUAGES)
const frCoverage = coverage.find((c) => c.languageCode === 'fr')
assert.equal(frCoverage?.totalLessons, 1)
assert.equal(frCoverage?.draftLessons, 1)
assert.equal(frCoverage?.incompleteTeachingCount, 1)

const exCov = analyzeExerciseCoverage(allLessons)
assert.equal(exCov.lessonsWithoutExercises, 1)
assert.equal(exCov.lessonsWithRepetitiveExercises, 1)
assert.ok(exCov.underrepresentedTypes.includes('fill_blank'))

const recs = generateAdminRecommendations(audits, coverage, exCov)
assert.ok(recs.some((r) => r.id === 'fix-critical-lessons'))
assert.ok(recs.some((r) => r.id === 'repair-malformed-blocks'))

console.log('PASS: curriculum quality audit, 10-language coverage, exercise distribution, and recommendations')
