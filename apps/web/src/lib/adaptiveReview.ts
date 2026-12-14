export type ReviewExerciseType =
  | 'multiple_choice'
  | 'fill_blank'
  | 'listening'
  | 'matching'
  | 'sentence_order'

export type ReviewMatchingGroup = {
  kind: 'left' | 'right'
  items: string[]
}

export type ReviewAttemptRecord = {
  exercise_id: string
  is_correct: boolean
  created_at: string
}

export type ReviewExerciseMetadata = {
  id: string
  lesson_id: string
  exercise_type: ReviewExerciseType
  prompt: string
  options: (string | ReviewMatchingGroup)[]
  hint: string | null
  position: number
  lesson_title?: string | null
  language_code?: string | null
  category_name?: string | null
  lesson_completed?: boolean
}

export type ReviewCandidate = {
  exerciseId: string
  prompt: string
  lessonId: string
  lessonTitle: string
  languageCode: string
  categoryName: string
  incorrectCount: number
  totalAttempts: number
  latestIsCorrect: boolean
  latestAttemptAt: string
  wasSubsequentlyCorrected: boolean
  isRepeatedMistake: boolean
  reviewedInSession: boolean
  lessonCompleted: boolean
  priorityScore: number
  exercise: ReviewExerciseMetadata | null
}

export type ReviewSessionOutcome = {
  exerciseId: string
  isCorrect: boolean
}

export type ReviewSessionResult = {
  reviewedCount: number
  correctCount: number
  accuracyPercent: number | null
  remainingCount: number
  exercisesCompletedInSession: string[]
}

export type VocabularyReviewItem = {
  id: string
  word: string
  translation: string
  pronunciation: string | null
  example_sentence: string | null
  status: 'learning' | 'known' | string
  review_count: number
}

function toTimestamp(value: string): number {
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

/**
 * Deterministically ranks exercises with at least one incorrect attempt.
 * Prioritizes:
 * 1. Not yet reviewed in the current session
 * 2. Latest attempt was incorrect
 * 3. Not subsequently answered correctly after the latest miss
 * 4. Higher number of incorrect attempts (repeated mistakes)
 * 5. Most recent attempt timestamp, then exerciseId
 */
/** Separates unresolved review work from exercises most recently answered correctly. */
export function partitionReviewCandidates<T extends { latestIsCorrect: boolean }>(
  candidates: T[],
): { needsAttention: T[]; recovered: T[] } {
  return {
    needsAttention: candidates.filter((candidate) => !candidate.latestIsCorrect),
    recovered: candidates.filter((candidate) => candidate.latestIsCorrect),
  }
}

export function rankReviewCandidates(
  attempts: ReviewAttemptRecord[],
  metadataByExerciseId: Record<string, ReviewExerciseMetadata | undefined>,
  reviewedInSessionIds: Set<string> | string[] = [],
): ReviewCandidate[] {
  if (!attempts.length) return []

  const reviewedSet = reviewedInSessionIds instanceof Set
    ? reviewedInSessionIds
    : new Set(reviewedInSessionIds)

  const grouped = new Map<string, ReviewAttemptRecord[]>()
  for (const attempt of attempts) {
    if (!attempt.exercise_id) continue
    const list = grouped.get(attempt.exercise_id)
    if (list) list.push(attempt)
    else grouped.set(attempt.exercise_id, [attempt])
  }

  const candidates: ReviewCandidate[] = []

  for (const [exerciseId, records] of grouped.entries()) {
    const incorrectCount = records.filter((r) => !r.is_correct).length
    if (incorrectCount === 0) continue

    const sorted = [...records].sort((a, b) => toTimestamp(a.created_at) - toTimestamp(b.created_at))
    const latest = sorted[sorted.length - 1]
    const latestIsCorrect = Boolean(latest?.is_correct)
    const latestAttemptAt = latest?.created_at ?? ''

    let latestIncorrectIdx = -1
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (!sorted[i].is_correct) {
        latestIncorrectIdx = i
        break
      }
    }

    const wasSubsequentlyCorrected =
      latestIncorrectIdx >= 0 &&
      sorted.slice(latestIncorrectIdx + 1).some((r) => r.is_correct)

    const meta = metadataByExerciseId[exerciseId] ?? null
    const reviewedInSession = reviewedSet.has(exerciseId)

    const priorityScore =
      (reviewedInSession ? 0 : 10000) +
      (latestIsCorrect ? 0 : 2000) +
      (wasSubsequentlyCorrected ? 0 : 1000) +
      incorrectCount * 100

    candidates.push({
      exerciseId,
      prompt: meta?.prompt?.trim() || 'Exercise prompt unavailable',
      lessonId: meta?.lesson_id ?? '',
      lessonTitle: meta?.lesson_title?.trim() || 'Untitled lesson',
      languageCode: meta?.language_code?.trim() || '',
      categoryName: meta?.category_name?.trim() || 'General',
      incorrectCount,
      totalAttempts: records.length,
      latestIsCorrect,
      latestAttemptAt,
      wasSubsequentlyCorrected,
      isRepeatedMistake: incorrectCount >= 2,
      reviewedInSession,
      lessonCompleted: Boolean(meta?.lesson_completed),
      priorityScore,
      exercise: meta,
    })
  }

  return candidates.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore
    const timeDiff = toTimestamp(b.latestAttemptAt) - toTimestamp(a.latestAttemptAt)
    if (timeDiff !== 0) return timeDiff
    return a.exerciseId.localeCompare(b.exerciseId)
  })
}

/**
 * Summarizes the current review session separately from historical attempts.
 * Never marks an incomplete lesson as completed.
 */
export function summarizeReviewSession(
  outcomes: Record<string, ReviewSessionOutcome>,
  totalQueueCount: number,
): ReviewSessionResult {
  const entries = Object.values(outcomes)
  const reviewedCount = entries.length
  const correctCount = entries.filter((entry) => entry.isCorrect).length
  const accuracyPercent = reviewedCount > 0 ? Math.round((correctCount / reviewedCount) * 100) : null
  const remainingCount = Math.max(0, totalQueueCount - reviewedCount)

  return {
    reviewedCount,
    correctCount,
    accuracyPercent,
    remainingCount,
    exercisesCompletedInSession: entries.filter((entry) => entry.isCorrect).map((entry) => entry.exerciseId),
  }
}

/**
 * Separates vocabulary_progress items into learning vs known groups.
 */
export function partitionVocabularyProgress<T extends { status: string }>(
  items: T[],
): { learning: T[]; known: T[] } {
  const learning: T[] = []
  const known: T[] = []
  for (const item of items) {
    if (item.status === 'known') known.push(item)
    else learning.push(item)
  }
  return { learning, known }
}
