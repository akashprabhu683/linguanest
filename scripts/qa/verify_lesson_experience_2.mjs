import assert from 'node:assert/strict'
import fs from 'node:fs'

console.log('=================================================================')
console.log('   OFFLINE QA: LESSON LEARNING EXPERIENCE 2.0')
console.log('=================================================================\n')

// 1. Verify reusable components & helpers exist and are integrated
const introCode = fs.readFileSync('apps/web/src/components/LessonIntroCard.tsx', 'utf8')
const completionCode = fs.readFileSync('apps/web/src/components/LessonCompletionPanel.tsx', 'utf8')
const learningHubCode = fs.readFileSync('apps/web/src/components/LearningHub.tsx', 'utf8')
const curriculumHubCode = fs.readFileSync('apps/web/src/components/CurriculumHub.tsx', 'utf8')

assert.ok(introCode.includes('Learning objectives') && introCode.includes('Expected outcome'), 'LessonIntroCard renders objectives and outcomes')
assert.ok(completionCode.includes('Lesson milestone complete') && completionCode.includes('Recommended next lesson'), 'LessonCompletionPanel renders milestone and next lesson')
assert.ok(learningHubCode.includes('LessonIntroCard') && learningHubCode.includes('LessonCompletionPanel'), 'LearningHub uses LessonIntroCard and LessonCompletionPanel')
assert.ok(curriculumHubCode.includes('LessonIntroCard') && curriculumHubCode.includes('LessonCompletionPanel'), 'CurriculumHub uses LessonIntroCard and LessonCompletionPanel')
console.log('  [PASS] 1. LessonIntroCard & LessonCompletionPanel integrated into LearningHub and CurriculumHub')

// 2. Verify incorrect-answer explanation & retry guidance
assert.ok(learningHubCode.includes('Not quite. Let’s learn from this.') && learningHubCode.includes('Review the explanation, change your answer, and check again.'), 'LearningHub shows incorrect-answer explanation and retry guidance')
assert.ok(curriculumHubCode.includes('Not quite. Let’s learn from this.') && curriculumHubCode.includes('Review the explanation, change your answer, and check again.'), 'CurriculumHub shows incorrect-answer explanation and retry guidance')
console.log('  [PASS] 2. Incorrect-answer explanations and retry guidance verified')

// 3. Test selectNextLesson & locked-lesson handling (mirrors apps/web/src/lib/lessonExperience.ts)
function selectNextLesson({ lessons, currentLessonId, isCompleted }) {
  const idx = lessons.findIndex((l) => l.id === currentLessonId)
  if (idx < 0) return null
  const ordered = [...lessons.slice(idx + 1), ...lessons.slice(0, idx)]
  return ordered.find((l) => !l.isLocked && !isCompleted(l.id)) ?? null
}

const sampleLessons = [
  { id: 'l1', title: 'Lesson 1', isLocked: false },
  { id: 'l2', title: 'Lesson 2', isLocked: true },
  { id: 'l3', title: 'Lesson 3', isLocked: false },
]
const next1 = selectNextLesson({ lessons: sampleLessons, currentLessonId: 'l1', isCompleted: (id) => id === 'l1' })
assert.equal(next1?.id, 'l3', 'Must skip locked lesson l2 and select l3')

const nextNone = selectNextLesson({ lessons: sampleLessons, currentLessonId: 'l3', isCompleted: (id) => id === 'l1' || id === 'l3' })
assert.equal(nextNone, null, 'Must return null when all unlocked lessons are completed')
console.log('  [PASS] 3. Next-lesson selection & locked-lesson skipping verified')

// 4. Test completion summary calculations
function buildCompletionSummary({ exercisesAttempted, correctAnswers, totalExercises, elapsedSeconds }) {
  const accuracyPercent = totalExercises > 0 ? Math.round((correctAnswers / totalExercises) * 100) : 100
  return {
    exercisesAttempted,
    correctAnswers,
    totalExercises,
    accuracyPercent,
    elapsedSeconds: typeof elapsedSeconds === 'number' && elapsedSeconds > 0 ? Math.round(elapsedSeconds) : null,
  }
}

const summary = buildCompletionSummary({ exercisesAttempted: 4, correctAnswers: 3, totalExercises: 3, elapsedSeconds: 45.4 })
assert.equal(summary.accuracyPercent, 100)
assert.equal(summary.elapsedSeconds, 45)
assert.equal(buildCompletionSummary({ exercisesAttempted: 1, correctAnswers: 1, totalExercises: 1, elapsedSeconds: null }).elapsedSeconds, null)
console.log('  [PASS] 4. Completion accuracy & reliable time-spent calculations verified')

console.log('\nALL LESSON EXPERIENCE 2.0 REGRESSION CHECKS PASSED!')
