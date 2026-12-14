export type InsightAttempt = {
  exercise_id: string
  is_correct: boolean
  created_at: string
}

export type InsightExerciseMeta = {
  id: string
  lesson_id: string
  exercise_type: string
  prompt: string
}

export type InsightLessonMeta = {
  id: string
  title: string
  language_code: string
  module_id?: string | null
  module_title?: string | null
  stage_code?: string | null
}

export type InsightLessonProgress = {
  lesson_id: string
  completed: boolean
  completed_at?: string | null
}

export type ConsistencyMetrics = {
  activeDaysCount: number
  activeDaysLast7: number
  activeDaysLast30: number
  weeklyPattern: { day: string; count: number }[]
  hasSufficientData: boolean
}

export type LanguageProgressSummary = {
  languageCode: string
  languageName: string
  completedLessons: number
  availableLessons: number
  completionPercent: number | null
  currentStageAndModule: string
  recentAttemptsCount: number
  needsAttentionCount: number
}

export type ExerciseTypeStrength = {
  exerciseType: string
  totalAttempts: number
  correctAttempts: number
  accuracyPercent: number | null
  status: 'strong' | 'developing' | 'weak' | 'insufficient_data'
  improving: boolean
}

export type StrengthsAnalysis = {
  byType: ExerciseTypeStrength[]
  strongTypes: string[]
  weakTypes: string[]
  improvingTypes: string[]
  repeatedMistakeCount: number
}

export type LearningHistoryItem = {
  id: string
  kind: 'lesson_completed' | 'exercise_attempt'
  title: string
  subtitle: string
  timestamp: string
  isCorrect?: boolean
  exerciseId?: string
  href: string
}

export type ActionableRecommendation = {
  id: string
  title: string
  reason: string
  actionLabel: string
  href: string
}

export const MIN_SAMPLE_FOR_CONCLUSION = 3

export function filterLearningActivityByLanguage(
  languageCode: string,
  attempts: InsightAttempt[],
  lessonProgress: InsightLessonProgress[],
  exercisesById: Record<string, InsightExerciseMeta | undefined>,
  lessonsById: Record<string, InsightLessonMeta | undefined>,
): { attempts: InsightAttempt[]; lessonProgress: InsightLessonProgress[] } {
  const languageLessonIds = new Set(
    Object.values(lessonsById)
      .filter((lesson): lesson is InsightLessonMeta => Boolean(lesson && lesson.language_code === languageCode))
      .map((lesson) => lesson.id),
  )
  return {
    attempts: attempts.filter((attempt) => {
      const exercise = exercisesById[attempt.exercise_id]
      return Boolean(exercise && languageLessonIds.has(exercise.lesson_id))
    }),
    lessonProgress: lessonProgress.filter((progress) => languageLessonIds.has(progress.lesson_id)),
  }
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function toDateKey(iso: string): string | null {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString().slice(0, 10)
}

export function computeConsistencyMetrics(
  attempts: InsightAttempt[],
  lessonProgress: InsightLessonProgress[],
  referenceDateIso = new Date().toISOString(),
): ConsistencyMetrics {
  const refTime = new Date(referenceDateIso).getTime()
  const dayCounts = new Map<string, number>()
  const weekdayCounts = new Map<string, number>(WEEKDAYS.map((d) => [d, 0]))

  const recordTimestamp = (iso?: string | null) => {
    if (!iso) return
    const key = toDateKey(iso)
    if (!key) return
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1)
    const d = new Date(iso)
    const jsDay = d.getUTCDay() // 0 = Sun, 1 = Mon...
    const label = WEEKDAYS[jsDay === 0 ? 6 : jsDay - 1]
    weekdayCounts.set(label, (weekdayCounts.get(label) ?? 0) + 1)
  }

  for (const a of attempts) recordTimestamp(a.created_at)
  for (const p of lessonProgress) {
    if (p.completed) recordTimestamp(p.completed_at)
  }

  const activeDays = Array.from(dayCounts.keys())
  let activeDaysLast7 = 0
  let activeDaysLast30 = 0

  for (const key of activeDays) {
    const diffDays = (refTime - new Date(`${key}T00:00:00Z`).getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays >= 0 && diffDays <= 7) activeDaysLast7 += 1
    if (diffDays >= 0 && diffDays <= 30) activeDaysLast30 += 1
  }

  return {
    activeDaysCount: activeDays.length,
    activeDaysLast7,
    activeDaysLast30,
    weeklyPattern: WEEKDAYS.map((day) => ({ day, count: weekdayCounts.get(day) ?? 0 })),
    hasSufficientData: activeDays.length >= 3 || attempts.length >= 5,
  }
}

export function computeLanguageProgressSummary(
  enrolledLanguages: { code: string; name: string }[],
  lessons: InsightLessonMeta[],
  lessonProgress: InsightLessonProgress[],
  attempts: InsightAttempt[],
  exercisesById: Record<string, InsightExerciseMeta | undefined>,
): LanguageProgressSummary[] {
  const completedSet = new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lesson_id))

  return enrolledLanguages.map((lang) => {
    const langLessons = lessons.filter((l) => l.language_code === lang.code)
    const availableLessons = langLessons.length
    const completedLessons = langLessons.filter((l) => completedSet.has(l.id)).length
    const completionPercent = availableLessons > 0 ? Math.round((completedLessons / availableLessons) * 100) : null

    const nextIncomplete = langLessons.find((l) => !completedSet.has(l.id))
    const currentStageAndModule = availableLessons === 0
      ? 'No published lessons'
      : nextIncomplete
        ? [nextIncomplete.stage_code, nextIncomplete.module_title ?? nextIncomplete.title].filter(Boolean).join(' · ')
        : 'All available lessons completed'

    const langLessonIds = new Set(langLessons.map((l) => l.id))
    const langAttempts = attempts.filter((a) => {
      const ex = exercisesById[a.exercise_id]
      return ex ? langLessonIds.has(ex.lesson_id) : false
    })

    const incorrectByExercise = new Map<string, number>()
    for (const a of langAttempts) {
      if (!a.is_correct) {
        incorrectByExercise.set(a.exercise_id, (incorrectByExercise.get(a.exercise_id) ?? 0) + 1)
      }
    }

    return {
      languageCode: lang.code,
      languageName: lang.name,
      completedLessons,
      availableLessons,
      completionPercent,
      currentStageAndModule,
      recentAttemptsCount: langAttempts.length,
      needsAttentionCount: incorrectByExercise.size,
    }
  })
}

export function analyzeExerciseStrengths(
  attempts: InsightAttempt[],
  exercisesById: Record<string, InsightExerciseMeta | undefined>,
): StrengthsAnalysis {
  const byTypeMap = new Map<string, InsightAttempt[]>()
  const incorrectCounts = new Map<string, number>()

  for (const attempt of attempts) {
    if (!attempt.is_correct) {
      incorrectCounts.set(attempt.exercise_id, (incorrectCounts.get(attempt.exercise_id) ?? 0) + 1)
    }
    const ex = exercisesById[attempt.exercise_id]
    if (!ex) continue
    const list = byTypeMap.get(ex.exercise_type)
    if (list) list.push(attempt)
    else byTypeMap.set(ex.exercise_type, [attempt])
  }

  const byType: ExerciseTypeStrength[] = []
  for (const [exerciseType, list] of byTypeMap.entries()) {
    const totalAttempts = list.length
    const correctAttempts = list.filter((a) => a.is_correct).length
    const accuracyPercent = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : null

    let status: ExerciseTypeStrength['status'] = 'insufficient_data'
    if (totalAttempts >= MIN_SAMPLE_FOR_CONCLUSION && accuracyPercent !== null) {
      if (accuracyPercent >= 80) status = 'strong'
      else if (accuracyPercent < 60) status = 'weak'
      else status = 'developing'
    }

    let improving = false
    if (totalAttempts >= 4) {
      const sorted = [...list].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
      const mid = Math.floor(sorted.length / 2)
      const firstHalf = sorted.slice(0, mid)
      const secondHalf = sorted.slice(mid)
      const firstAcc = firstHalf.filter((a) => a.is_correct).length / firstHalf.length
      const secondAcc = secondHalf.filter((a) => a.is_correct).length / secondHalf.length
      improving = secondAcc - firstAcc >= 0.15
    }

    byType.push({
      exerciseType,
      totalAttempts,
      correctAttempts,
      accuracyPercent,
      status,
      improving,
    })
  }

  byType.sort((a, b) => b.totalAttempts - a.totalAttempts)

  let repeatedMistakeCount = 0
  for (const count of incorrectCounts.values()) {
    if (count >= 2) repeatedMistakeCount += 1
  }

  return {
    byType,
    strongTypes: byType.filter((t) => t.status === 'strong').map((t) => t.exerciseType),
    weakTypes: byType.filter((t) => t.status === 'weak').map((t) => t.exerciseType),
    improvingTypes: byType.filter((t) => t.improving).map((t) => t.exerciseType),
    repeatedMistakeCount,
  }
}

export function buildLearningHistory(
  attempts: InsightAttempt[],
  lessonProgress: InsightLessonProgress[],
  exercisesById: Record<string, InsightExerciseMeta | undefined>,
  lessonsById: Record<string, InsightLessonMeta | undefined>,
  searchQuery = '',
): LearningHistoryItem[] {
  const items: LearningHistoryItem[] = []

  for (const prog of lessonProgress) {
    if (!prog.completed || !prog.completed_at) continue
    const lesson = lessonsById[prog.lesson_id]
    if (!lesson) continue
    items.push({
      id: `lesson-${prog.lesson_id}`,
      kind: 'lesson_completed',
      title: lesson.title,
      subtitle: `Completed lesson · ${lesson.language_code.toUpperCase()}`,
      timestamp: prog.completed_at,
      href: '#learning-paths',
    })
  }

  for (let i = 0; i < attempts.length; i++) {
    const a = attempts[i]
    const ex = exercisesById[a.exercise_id]
    if (!ex) continue
    const lesson = lessonsById[ex.lesson_id]
    items.push({
      id: `attempt-${a.exercise_id}-${i}`,
      kind: 'exercise_attempt',
      title: ex.prompt,
      subtitle: `${ex.exercise_type.replace('_', ' ')} · ${lesson?.title ?? 'Lesson'}`,
      timestamp: a.created_at,
      isCorrect: a.is_correct,
      exerciseId: a.exercise_id,
      href: a.is_correct ? '#learning-paths' : '#review-center',
    })
  }

  items.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))

  const q = searchQuery.trim().toLowerCase()
  if (!q) return items.slice(0, 20)
  return items
    .filter((item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q))
    .slice(0, 20)
}

export function generateActionableRecommendations(params: {
  languageSummary: LanguageProgressSummary | null
  strengths: StrengthsAnalysis
  learningVocabCount: number
}): ActionableRecommendation[] {
  const recs: ActionableRecommendation[] = []
  const { languageSummary, strengths, learningVocabCount } = params

  if (languageSummary && languageSummary.availableLessons > languageSummary.completedLessons) {
    recs.push({
      id: 'continue-lesson',
      title: 'Continue your next unlocked lesson',
      reason: `You have completed ${languageSummary.completedLessons} of ${languageSummary.availableLessons} available lessons in ${languageSummary.languageName}.`,
      actionLabel: 'Go to Learning paths',
      href: '#learning-paths',
    })
  }

  if (strengths.repeatedMistakeCount > 0) {
    recs.push({
      id: 'review-repeated-mistakes',
      title: 'Revisit repeated mistakes',
      reason: `${strengths.repeatedMistakeCount} exercise${strengths.repeatedMistakeCount === 1 ? '' : 's'} had 2 or more incorrect attempts.`,
      actionLabel: 'Open Review Center',
      href: '#review-center',
    })
  }

  if (strengths.weakTypes.length > 0) {
    const firstWeak = strengths.weakTypes[0]
    recs.push({
      id: 'practice-weak-type',
      title: `Practice ${firstWeak.replace('_', ' ')} exercises`,
      reason: `Your accuracy in ${firstWeak.replace('_', ' ')} is below 60% across at least ${MIN_SAMPLE_FOR_CONCLUSION} attempts.`,
      actionLabel: 'Practice in lessons',
      href: '#learning-paths',
    })
  }

  if (learningVocabCount > 0) {
    recs.push({
      id: 'revisit-vocabulary',
      title: 'Review learning-status vocabulary',
      reason: `${learningVocabCount} word${learningVocabCount === 1 ? ' is' : 's are'} currently marked as learning.`,
      actionLabel: 'Review vocabulary',
      href: '#review-center',
    })
  }

  return recs
}


export type ActivityCalendarEvent = {
  id: string
  kind: 'lesson_completed' | 'exercise_attempt'
  title: string
  timestamp: string
  isCorrect?: boolean
}

export type ActivityCalendarDay = {
  date: string
  activityCount: number
  attempts: number
  lessonsCompleted: number
  events: ActivityCalendarEvent[]
}

export type ActivityCalendar = {
  days: ActivityCalendarDay[]
  activeDays: number
  totalActivities: number
  startDate: string
  endDate: string
}

function dateKeyInTimeZone(value: string | Date, timeZone: string): string | null {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const part = (type: string) => parts.find((item) => item.type === type)?.value
  const year = part('year')
  const month = part('month')
  const day = part('day')
  return year && month && day ? `${year}-${month}-${day}` : null
}

function shiftDateKey(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function buildActivityCalendar(params: {
  languageCode: string
  attempts: InsightAttempt[]
  lessonProgress: InsightLessonProgress[]
  exercisesById: Record<string, InsightExerciseMeta | undefined>
  lessonsById: Record<string, InsightLessonMeta | undefined>
  timeZone?: string
  referenceDate?: Date
}): ActivityCalendar {
  const {
    languageCode,
    attempts,
    lessonProgress,
    exercisesById,
    lessonsById,
    timeZone = 'UTC',
    referenceDate = new Date(),
  } = params
  const endDate = dateKeyInTimeZone(referenceDate, timeZone) ?? referenceDate.toISOString().slice(0, 10)
  const endDateUtc = new Date(`${endDate}T12:00:00Z`)
  const daysSinceMonday = (endDateUtc.getUTCDay() + 6) % 7
  const currentWeekMonday = shiftDateKey(endDate, -daysSinceMonday)
  const startDate = shiftDateKey(currentWeekMonday, -25 * 7)
  const dayMap = new Map<string, ActivityCalendarDay>()

  const ensureDay = (date: string): ActivityCalendarDay => {
    let day = dayMap.get(date)
    if (!day) {
      day = { date, activityCount: 0, attempts: 0, lessonsCompleted: 0, events: [] }
      dayMap.set(date, day)
    }
    return day
  }

  const addEvent = (event: ActivityCalendarEvent) => {
    const date = dateKeyInTimeZone(event.timestamp, timeZone)
    if (!date || date < startDate || date > endDate) return
    const day = ensureDay(date)
    day.activityCount += 1
    if (event.kind === 'exercise_attempt') day.attempts += 1
    else day.lessonsCompleted += 1
    day.events.push(event)
  }

  for (let index = 0; index < attempts.length; index += 1) {
    const attempt = attempts[index]
    const exercise = exercisesById[attempt.exercise_id]
    if (!exercise) continue
    const lesson = lessonsById[exercise.lesson_id]
    if (!lesson || lesson.language_code !== languageCode) continue
    addEvent({
      id: `attempt-${attempt.exercise_id}-${index}`,
      kind: 'exercise_attempt',
      title: exercise.prompt,
      timestamp: attempt.created_at,
      isCorrect: attempt.is_correct,
    })
  }

  for (const progress of lessonProgress) {
    if (!progress.completed || !progress.completed_at) continue
    const lesson = lessonsById[progress.lesson_id]
    if (!lesson || lesson.language_code !== languageCode) continue
    addEvent({
      id: `lesson-${progress.lesson_id}`,
      kind: 'lesson_completed',
      title: lesson.title,
      timestamp: progress.completed_at,
    })
  }

  const days: ActivityCalendarDay[] = []
  for (let offset = 0; offset < 26 * 7; offset += 1) {
    const date = shiftDateKey(startDate, offset)
    if (date > endDate) break
    const day = dayMap.get(date) ?? { date, activityCount: 0, attempts: 0, lessonsCompleted: 0, events: [] }
    day.events.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
    days.push(day)
  }

  return {
    days,
    activeDays: days.filter((day) => day.activityCount > 0).length,
    totalActivities: days.reduce((total, day) => total + day.activityCount, 0),
    startDate,
    endDate,
  }
}
