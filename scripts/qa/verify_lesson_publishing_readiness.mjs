import assert from 'node:assert/strict'
import { assessLessonReadiness } from '../../apps/web/src/lib/lessonPublishingReadiness.ts'

const complete = assessLessonReadiness({
  title: 'Basic greetings',
  summary: 'Learn useful greetings and polite expressions.',
  teachingHeadings: ['Greetings', 'Polite expressions'],
  exercises: [{ prompt: 'Choose the greeting.', expectedAnswerConfigured: true }],
})
assert.equal(complete.ready, true)
assert.equal(complete.failedCount, 0)

const empty = assessLessonReadiness({ title: '', summary: '', teachingHeadings: [], exercises: [] })
assert.equal(empty.ready, false)
assert.equal(empty.failedCount, 5)

const missingPrompt = assessLessonReadiness({
  title: 'Greetings',
  summary: 'A sufficiently long lesson summary.',
  teachingHeadings: ['Greeting words'],
  exercises: [{ prompt: ' ', expectedAnswerConfigured: true }],
})
assert.equal(missingPrompt.checks.find((check) => check.id === 'prompts')?.passed, false)

const missingAnswerKey = assessLessonReadiness({
  title: 'Greetings',
  summary: 'A sufficiently long lesson summary.',
  teachingHeadings: ['Greeting words'],
  exercises: [{ prompt: 'Select a greeting.', expectedAnswerConfigured: false }],
})
assert.equal(missingAnswerKey.checks.find((check) => check.id === 'answer-keys')?.passed, false)

const blankHeading = assessLessonReadiness({
  title: 'Greetings',
  summary: 'A sufficiently long lesson summary.',
  teachingHeadings: ['  '],
  exercises: [{ prompt: 'Select a greeting.', expectedAnswerConfigured: true }],
})
assert.equal(blankHeading.checks.find((check) => check.id === 'teaching')?.passed, false)

console.log('Lesson publishing readiness: 5 scenarios passed.')
