import assert from 'node:assert/strict'
import { validateLessonContentStructure } from '../../apps/web/src/lib/lessonContentValidation.ts'

const valid = validateLessonContentStructure({
  sections: [
    { type: 'text', heading: 'Greetings', body: 'Learn common greetings.', examples: [{ target: 'Bonjour', translation: 'Hello' }] },
    { type: 'table', heading: 'Pronouns', columns: ['French', 'English'], rows: [['je', 'I'], ['tu', 'you']] },
    { type: 'steps', heading: 'Build a phrase', items: ['Choose a subject', 'Add a verb'] },
  ],
  exercises: [
    { exercise_type: 'multiple_choice', prompt: 'Choose hello.', options: ['Bonjour', 'Merci'], expected_answer: 'Bonjour' },
    { exercise_type: 'fill_blank', prompt: 'Complete the phrase.', options: [], expected_answer: 'Bonjour' },
    { exercise_type: 'listening', prompt: 'Choose what you hear.', options: ['Bonjour', 'Merci'], expected_answer: 'Merci' },
    { exercise_type: 'matching', prompt: 'Match the words.', options: ['bonjour :: hello', 'merci :: thanks'], expected_answer: '{"bonjour":"hello","merci":"thanks"}' },
    { exercise_type: 'sentence_order', prompt: 'Arrange the sentence.', options: ['m’appelle', 'Je', 'Lina', '.'], expected_answer: '["Je","m’appelle","Lina","."]' },
  ],
})
assert.equal(valid.valid, true)
assert.equal(valid.issues.length, 0)
assert.equal(valid.checkedSections, 3)
assert.equal(valid.checkedExercises, 5)

const malformedTable = validateLessonContentStructure({
  sections: [{ type: 'table', heading: 'Forms', columns: ['One', 'Two'], rows: [['only one cell', '']] }],
  exercises: [],
})
assert.ok(malformedTable.issues.some((issue) => issue.id === 'table-row-shape'))

const incompleteSteps = validateLessonContentStructure({
  sections: [{ type: 'steps', heading: 'Process', items: ['Start', '  '] }],
  exercises: [],
})
assert.ok(incompleteSteps.issues.some((issue) => issue.id === 'steps-items'))

const incompleteExample = validateLessonContentStructure({
  sections: [{ type: 'vocabulary', heading: 'Words', examples: [{ target: 'bonjour', translation: ' ' }] }],
  exercises: [],
})
assert.ok(incompleteExample.issues.some((issue) => issue.id === 'example-translation'))

const invalidChoice = validateLessonContentStructure({
  sections: [],
  exercises: [{ exercise_type: 'multiple_choice', prompt: 'Pick one.', options: ['A', 'B'], expected_answer: 'C' }],
})
assert.ok(invalidChoice.issues.some((issue) => issue.id === 'choice-answer'))

const invalidMatching = validateLessonContentStructure({
  sections: [],
  exercises: [{ exercise_type: 'matching', prompt: 'Match.', options: ['a :: A', 'b :: B'], expected_answer: '{"a":"A","b":"C"}' }],
})
assert.ok(invalidMatching.issues.some((issue) => issue.id === 'matching-answer'))

const invalidSentenceOrder = validateLessonContentStructure({
  sections: [],
  exercises: [{ exercise_type: 'sentence_order', prompt: 'Order.', options: ['A', 'B', 'B'], expected_answer: '["A","B"]' }],
})
assert.ok(invalidSentenceOrder.issues.some((issue) => issue.id === 'sentence-answer'))

const malformedStoredData = validateLessonContentStructure({
  sections: [null, { type: 'table', heading: 'Broken', columns: [null, 'Two'], rows: [null] }],
  exercises: [null],
})
assert.ok(malformedStoredData.issues.some((issue) => issue.id === 'section-shape'))
assert.ok(malformedStoredData.issues.some((issue) => issue.id === 'exercise-shape'))

console.log('Lesson content structural validation: 8 scenarios passed.')
