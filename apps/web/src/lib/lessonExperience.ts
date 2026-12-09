import type { TeachingSection } from '../components/LessonContentRenderer'

export type LessonLike = {
  id: string
  language_code: string
  title: string
  summary: string
  estimated_minutes?: number | null
  content?: { sections?: TeachingSection[] }
}

export type LessonIntroData = {
  title: string
  languageCode: string
  summary: string
  objectives: string[]
  expectedOutcome: string
  estimatedMinutes: number | null
  prerequisiteTitle: string | null
}

export function buildLessonIntro(
  lesson: LessonLike,
  options: { totalExercises?: number; prerequisiteTitle?: string | null } = {},
): LessonIntroData {
  const sections = lesson.content?.sections ?? []
  const objectives = sections
    .map((s) => s.heading?.trim())
    .filter((h): h is string => Boolean(h && h.length > 0))
    .slice(0, 4)

  const count = options.totalExercises ?? 0
  const expectedOutcome =
    count > 0
      ? `Complete ${count} practice ${count === 1 ? 'exercise' : 'exercises'} to apply ${lesson.title.toLowerCase()}.`
      : `Review the core concepts in ${lesson.title}.`

  return {
    title: lesson.title,
    languageCode: lesson.language_code,
    summary: lesson.summary,
    objectives,
    expectedOutcome,
    estimatedMinutes:
      typeof lesson.estimated_minutes === 'number' && lesson.estimated_minutes > 0
        ? lesson.estimated_minutes
        : null,
    prerequisiteTitle: options.prerequisiteTitle?.trim() || null,
  }
}

export type ExerciseAttemptSummary = {
  exerciseId: string
  prompt: string
  hadIncorrectAttempt: boolean
  isCompleted: boolean
}

export type CompletionSummary = {
  exercisesAttempted: number
  correctAnswers: number
  totalExercises: number
  accuracyPercent: number
  elapsedSeconds: number | null
  conceptsLearned: string[]
  areasToReview: string[]
}

export function buildCompletionSummary(params: {
  exercisesAttempted: number
  correctAnswers: number
  totalExercises: number
  elapsedSeconds?: number | null
  exerciseOutcomes?: ExerciseAttemptSummary[]
}): CompletionSummary {
  const { exercisesAttempted, correctAnswers, totalExercises, elapsedSeconds, exerciseOutcomes = [] } = params
  const accuracyPercent = totalExercises > 0 ? Math.round((correctAnswers / totalExercises) * 100) : 100

  const conceptsLearned = exerciseOutcomes
    .filter((item) => item.isCompleted && !item.hadIncorrectAttempt)
    .map((item) => item.prompt)
    .slice(0, 3)

  const areasToReview = exerciseOutcomes
    .filter((item) => item.hadIncorrectAttempt)
    .map((item) => item.prompt)
    .slice(0, 3)

  return {
    exercisesAttempted,
    correctAnswers,
    totalExercises,
    accuracyPercent,
    elapsedSeconds: typeof elapsedSeconds === 'number' && elapsedSeconds > 0 ? Math.round(elapsedSeconds) : null,
    conceptsLearned,
    areasToReview,
  }
}

export function selectNextLesson<T extends { id: string; isLocked?: boolean }>(params: {
  lessons: T[]
  currentLessonId: string
  isCompleted: (lessonId: string) => boolean
  isUnlocked?: (lesson: T) => boolean
}): T | null {
  const { lessons, currentLessonId, isCompleted, isUnlocked } = params
  const currentIndex = lessons.findIndex((l) => l.id === currentLessonId)
  if (currentIndex < 0) return null

  const orderedCandidates = [
    ...lessons.slice(currentIndex + 1),
    ...lessons.slice(0, currentIndex),
  ]

  return (
    orderedCandidates.find(
      (lesson) => !lesson.isLocked && (isUnlocked ? isUnlocked(lesson) : true) && !isCompleted(lesson.id),
    ) ?? null
  )
}
