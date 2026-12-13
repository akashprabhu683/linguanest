import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const qualityUrl = pathToFileURL(path.join(root, 'apps/web/src/lib/curriculumQuality.ts')).href
const improvementUrl = pathToFileURL(path.join(root, 'apps/web/src/lib/curriculumImprovement.ts')).href
const { auditLessonQuality } = await import(qualityUrl)
const { buildImprovementQueue, compareLessonAudits } = await import(improvementUrl)

const makeLesson = (patch = {}) => ({
  id: 'lesson-1',
  language_code: 'fr',
  category_code: 'grammar',
  level: 'beginner',
  stage_code: 'A1',
  title: 'French articles',
  summary: 'Learn French articles and their basic use.',
  is_published: false,
  content: { sections: [{ heading: 'Overview', body: 'French nouns use grammatical gender and articles.' }] },
  exercises: [
    { exercise_type: 'multiple_choice', prompt: 'Choose the article.' },
    { exercise_type: 'fill_blank', prompt: 'Complete the sentence.' },
    { exercise_type: 'listening', prompt: 'Listen and identify the article.' },
    { exercise_type: 'matching', prompt: 'Match each article to its noun.' },
    { exercise_type: 'sentence_order', prompt: 'Arrange the words.' },
  ],
  ...patch,
})

const critical = auditLessonQuality(makeLesson({ content: {}, exercises: [] }))
const complete = auditLessonQuality(makeLesson({
  content: { sections: [{ heading: 'Overview', body: 'French nouns use grammatical gender and articles.' }] },
  exercises: [
    { exercise_type: 'multiple_choice', prompt: 'Choose the article.' },
    { exercise_type: 'fill_blank', prompt: 'Complete the sentence.' },
    { exercise_type: 'listening', prompt: 'Listen and identify the article.' },
    { exercise_type: 'matching', prompt: 'Match each article to its noun.' },
    { exercise_type: 'sentence_order', prompt: 'Arrange the words.' },
  ],
}))
const queue = buildImprovementQueue([complete, critical])
assert.equal(queue.length, 1, 'Structurally complete lessons must not appear in the queue')
assert.equal(queue[0].lessonId, 'lesson-1')
assert.equal(queue[0].severity, 'Critical')
assert.ok(queue[0].issues.length > 0)

const insufficient = auditLessonQuality(makeLesson({ summary: '', content: {}, exercises: [] }))
const insufficientQueue = buildImprovementQueue([insufficient])
assert.equal(insufficientQueue[0].issues[0].checkId, 'insufficient_data')

const before = auditLessonQuality(makeLesson({ exercises: [] }))
const after = auditLessonQuality(makeLesson())
const comparison = compareLessonAudits(before, after)
assert.ok(comparison.resolvedIssueIds.includes('exercises_present'))
assert.deepEqual(comparison.remainingIssueIds, [])
assert.deepEqual(comparison.newIssueIds, [])
assert.ok(typeof comparison.scoreChange === 'number')

console.log('PASS: curriculum improvement queue, insufficient-data handling, and audit comparison')
