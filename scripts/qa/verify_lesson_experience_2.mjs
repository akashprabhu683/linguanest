import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

console.log('=================================================================')
console.log('   OFFLINE QA: LESSON LEARNING EXPERIENCE 2.0')
console.log('=================================================================\n')

// 1. Verify reusable components & helpers are integrated
const introCode = fs.readFileSync('apps/web/src/components/LessonIntroCard.tsx', 'utf8')
const completionCode = fs.readFileSync('apps/web/src/components/LessonCompletionPanel.tsx', 'utf8')
const learningHubCode = fs.readFileSync('apps/web/src/components/LearningHub.tsx', 'utf8')
const curriculumHubCode = fs.readFileSync('apps/web/src/components/CurriculumHub.tsx', 'utf8')

assert.ok(introCode.includes('Learning objectives') && introCode.includes('Expected outcome'), 'LessonIntroCard renders objectives and outcomes')
assert.ok(completionCode.includes('Lesson milestone complete') && completionCode.includes('Recommended next lesson'), 'LessonCompletionPanel renders milestone and next lesson')
assert.ok(!completionCode.includes('Concepts mastered'), 'LessonCompletionPanel must not claim mastery from a single correct answer')
assert.ok(learningHubCode.includes('LessonIntroCard') && learningHubCode.includes('LessonCompletionPanel'), 'LearningHub uses LessonIntroCard and LessonCompletionPanel')
assert.ok(curriculumHubCode.includes('LessonIntroCard') && curriculumHubCode.includes('LessonCompletionPanel'), 'CurriculumHub uses LessonIntroCard and LessonCompletionPanel')
console.log('  [PASS] 1. LessonIntroCard & LessonCompletionPanel integration and terminology verified')

// 2. Test actual production helpers from apps/web/src/lib/lessonExperience.ts via Node --experimental-strip-types
const helperUrl = new URL('../../apps/web/src/lib/lessonExperience.ts', import.meta.url).href
const runnerScript = `
import assert from 'node:assert/strict';
import { buildLessonIntro, buildCompletionSummary, selectNextLesson } from ${JSON.stringify(helperUrl)};

// 2a. buildLessonIntro
const intro = buildLessonIntro(
  {
    id: 'l1',
    language_code: 'fr',
    title: 'French Greetings',
    summary: 'Learn how to greet people politely.',
    estimated_minutes: 6,
    content: { sections: [{ heading: 'Bonjour & Salut' }, { heading: 'Polite replies' }] },
  },
  { totalExercises: 4, prerequisiteTitle: 'French Alphabet' },
);
assert.deepEqual(intro.objectives, ['Bonjour & Salut', 'Polite replies']);
assert.equal(intro.estimatedMinutes, 6);
assert.equal(intro.prerequisiteTitle, 'French Alphabet');
assert.ok(intro.expectedOutcome.includes('4 practice exercises'));

// 2b. selectNextLesson (unlocked, locked, completed, missing current)
const lessons = [
  { id: 'l1', title: 'Lesson 1', status: 'available' },
  { id: 'l2', title: 'Lesson 2', status: 'in_development' },
  { id: 'l3', title: 'Lesson 3', status: 'available' },
];
const next = selectNextLesson({
  lessons,
  currentLessonId: 'l1',
  isCompleted: (id) => id === 'l1',
  isUnlocked: (l) => l.status === 'available',
});
assert.equal(next?.id, 'l3', 'Must skip locked lesson l2 and select l3');

const none = selectNextLesson({
  lessons,
  currentLessonId: 'l3',
  isCompleted: (id) => id === 'l1' || id === 'l3',
  isUnlocked: (l) => l.status === 'available',
});
assert.equal(none, null, 'Must return null when all unlocked lessons are completed');

const missing = selectNextLesson({
  lessons,
  currentLessonId: 'does-not-exist',
  isCompleted: () => false,
});
assert.equal(missing, null, 'Must return null when currentLessonId is missing');

// 2c. buildCompletionSummary (accuracy, elapsed time, outcomes)
const summary = buildCompletionSummary({
  exercisesAttempted: 4,
  correctAnswers: 3,
  totalExercises: 3,
  elapsedSeconds: 45.4,
  exerciseOutcomes: [
    { exerciseId: 'e1', prompt: 'Q1', hadIncorrectAttempt: false, isCompleted: true },
    { exerciseId: 'e2', prompt: 'Q2', hadIncorrectAttempt: true, isCompleted: true },
  ],
});
assert.equal(summary.accuracyPercent, 100);
assert.equal(summary.elapsedSeconds, 45);
assert.deepEqual(summary.conceptsLearned, ['Q1']);
assert.deepEqual(summary.areasToReview, ['Q2']);
assert.equal(buildCompletionSummary({ exercisesAttempted: 1, correctAnswers: 1, totalExercises: 1, elapsedSeconds: null }).elapsedSeconds, null);
`

execFileSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', runnerScript], {
  cwd: path.resolve('.'),
  stdio: 'inherit',
})
console.log('  [PASS] 2. Production helpers (buildLessonIntro, selectNextLesson, buildCompletionSummary) verified')

console.log('\nALL LESSON EXPERIENCE 2.0 REGRESSION CHECKS PASSED!')
