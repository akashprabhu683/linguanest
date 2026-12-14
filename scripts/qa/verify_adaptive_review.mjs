import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')

const adaptiveReviewUrl = pathToFileURL(
  path.join(repoRoot, 'apps/web/src/lib/adaptiveReview.ts'),
).href

const {
  partitionReviewCandidates,
  rankReviewCandidates,
  summarizeReviewSession,
  partitionVocabularyProgress,
} = await import(adaptiveReviewUrl)

// 1. Empty history
assert.deepEqual(rankReviewCandidates([], {}), [], 'Empty history should return empty queue')

// 2. Prioritize repeated mistakes, latest-attempt incorrect, and previously corrected exercises
const attempts = [
  // ex-1: 1 miss, then corrected
  { exercise_id: 'ex-1', is_correct: false, created_at: '2026-12-01T10:00:00Z' },
  { exercise_id: 'ex-1', is_correct: true, created_at: '2026-12-01T10:05:00Z' },
  // ex-2: 3 misses, latest is incorrect (repeated mistake)
  { exercise_id: 'ex-2', is_correct: false, created_at: '2026-12-01T09:00:00Z' },
  { exercise_id: 'ex-2', is_correct: false, created_at: '2026-12-01T09:05:00Z' },
  { exercise_id: 'ex-2', is_correct: false, created_at: '2026-12-01T09:10:00Z' },
  // ex-3: 1 miss, latest is incorrect (single miss)
  { exercise_id: 'ex-3', is_correct: false, created_at: '2026-12-01T11:00:00Z' },
  // ex-4: only correct attempts -> should not appear in review queue
  { exercise_id: 'ex-4', is_correct: true, created_at: '2026-12-01T12:00:00Z' },
]

const metadata = {
  'ex-1': {
    id: 'ex-1',
    lesson_id: 'lesson-1',
    exercise_type: 'multiple_choice',
    prompt: 'Select hello',
    options: ['Bonjour', 'Merci'],
    hint: null,
    position: 1,
    lesson_title: 'Greetings',
    language_code: 'fr',
    category_name: 'Basics',
    lesson_completed: false,
  },
  'ex-2': {
    id: 'ex-2',
    lesson_id: 'lesson-1',
    exercise_type: 'fill_blank',
    prompt: 'Type thank you',
    options: [],
    hint: 'Starts with M',
    position: 2,
    lesson_title: 'Greetings',
    language_code: 'fr',
    category_name: 'Basics',
    lesson_completed: false,
  },
}

const ranked = rankReviewCandidates(attempts, metadata)
assert.equal(ranked.length, 3, 'Duplicate attempts for same exercise should be grouped')
assert.equal(ranked[0].exerciseId, 'ex-2', 'Repeated mistake with latest incorrect should rank first')
assert.equal(ranked[0].isRepeatedMistake, true)
assert.equal(ranked[0].incorrectCount, 3)
assert.equal(ranked[1].exerciseId, 'ex-3', 'Single miss not yet corrected should rank ahead of corrected item')
assert.equal(ranked[1].isRepeatedMistake, false)
assert.equal(ranked[1].lessonTitle, 'Untitled lesson', 'Missing metadata should fall back safely')
assert.equal(ranked[1].categoryName, 'General', 'Missing category should fall back safely')
assert.equal(ranked[2].exerciseId, 'ex-1', 'Previously corrected exercise should rank lowest')
assert.equal(ranked[2].wasSubsequentlyCorrected, true)
assert.equal(ranked[2].latestIsCorrect, true)

// 3. Reviewed in current session deprioritization
const rankedWithSession = rankReviewCandidates(attempts, metadata, new Set(['ex-2']))
assert.equal(rankedWithSession[rankedWithSession.length - 1].exerciseId, 'ex-2', 'Reviewed-in-session item should move after unreviewed items')

// 3b. Corrected items leave the active queue but remain in recovered history.
const { needsAttention, recovered } = partitionReviewCandidates(ranked)
assert.deepEqual(needsAttention.map((item) => item.exerciseId), ['ex-2', 'ex-3'])
assert.deepEqual(recovered.map((item) => item.exerciseId), ['ex-1'])
assert.equal(recovered[0].latestIsCorrect, true)

// 4. Review-session completion calculations & no accidental lesson completion
const emptySummary = summarizeReviewSession({}, 3)
assert.equal(emptySummary.reviewedCount, 0)
assert.equal(emptySummary.accuracyPercent, null)
assert.equal(emptySummary.remainingCount, 3)

const partialSummary = summarizeReviewSession(
  {
    'ex-2': { exerciseId: 'ex-2', isCorrect: true },
    'ex-3': { exerciseId: 'ex-3', isCorrect: false },
  },
  3,
)
assert.equal(partialSummary.reviewedCount, 2)
assert.equal(partialSummary.correctCount, 1)
assert.equal(partialSummary.accuracyPercent, 50)
assert.equal(partialSummary.remainingCount, 1)
assert.deepEqual(partialSummary.exercisesCompletedInSession, ['ex-2'])
assert.equal('lessonCompleted' in partialSummary, false, 'Review summary must not mark lessons completed')

// 5. Vocabulary progress partitioning
const { learning, known } = partitionVocabularyProgress([
  { id: 'v1', status: 'learning' },
  { id: 'v2', status: 'known' },
  { id: 'v3', status: 'learning' },
])
assert.equal(learning.length, 2)
assert.equal(known.length, 1)

// 6. Safe data-access assumptions in ReviewCenter.tsx
const reviewCenterSource = fs.readFileSync(
  path.join(repoRoot, 'apps/web/src/components/ReviewCenter.tsx'),
  'utf8',
)
assert.ok(
  reviewCenterSource.includes("supabase.rpc('submit_lesson_exercise'"),
  'ReviewCenter must use protected submit_lesson_exercise RPC',
)
assert.equal(
  reviewCenterSource.includes('expected_answer') && reviewCenterSource.includes("from('lesson_exercises')"),
  true,
)
assert.equal(
  reviewCenterSource.includes(".from('lesson_exercises')\n          .select('id, lesson_id, exercise_type, prompt, options, hint, position')"),
  true,
  'ReviewCenter must not select private answer keys from lesson_exercises',
)

const insightsSource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/LearningInsights.tsx'), 'utf8')
assert.ok(insightsSource.includes("onNavigate(item.isCorrect === false ? 'review' : 'learning-paths'"), 'History actions must use workspace navigation')
assert.ok(insightsSource.includes('item.exerciseId'), 'History actions must pass the exercise identity')
const workspaceSource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/LearnerWorkspace.tsx'), 'utf8')
assert.ok(workspaceSource.includes('linguanest:sound-effects-v1'), 'Workspace must persist sound effects preference')
assert.ok(workspaceSource.includes('Sound on') && workspaceSource.includes('Sound off'), 'Workspace must expose sound toggle')
const toastSource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/ToastProvider.tsx'), 'utf8')
assert.ok(toastSource.includes("document.addEventListener('pointerdown', onPointerDown, true)"), 'Sound must play from a real pointer gesture')
assert.ok(toastSource.includes("document.addEventListener('keydown', onKeyDown, true)"), 'Sound must support keyboard activation')
assert.ok(toastSource.includes('showFeedback'), 'Toast provider must expose answer feedback')
assert.ok(toastSource.includes('zIndex: 99999'), 'Feedback toast must render above app overlays')
const learningHubSource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/LearningHub.tsx'), 'utf8')
assert.ok(learningHubSource.includes('showFeedback(result.is_correct'), 'Lesson answers must display feedback toasts')
const reviewCenterSource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/ReviewCenter.tsx'), 'utf8')
assert.ok(reviewCenterSource.includes('showFeedback(result.is_correct'), 'Review answers must display feedback toasts')
const vocabularySource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/VocabularyHub.tsx'), 'utf8')
assert.ok(vocabularySource.includes('showFeedback(known ?'), 'Vocabulary reviews must display confirmation toasts')
const gamificationSource = fs.readFileSync(path.join(repoRoot, 'apps/web/src/components/GamificationHub.tsx'), 'utf8')
assert.ok(gamificationSource.includes("'linguanest:sound-effects-v1'"), 'Gamification sound setting must use the sitewide preference key')
assert.ok(toastSource.includes("getItem(SOUND_EFFECTS_KEY) !== 'false'"), 'Sound effects must default to enabled')
console.log('PASS: adaptive review prioritization, session summary, vocabulary partitioning, and safety checks')
