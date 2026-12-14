import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRightIcon as ArrowRight,
  CalendarCheckIcon as CalendarCheck,
  CalendarBlankIcon as CalendarBlank,
  ChartBarIcon as ChartBar,
  ClockCounterClockwiseIcon as ClockCounterClockwise,
  CompassIcon as Compass,
  MagnifyingGlassIcon as MagnifyingGlass,
  TrendUpIcon as TrendUp,
} from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import {
  analyzeExerciseStrengths,
  buildActivityCalendar,
  buildLearningHistory,
  computeConsistencyMetrics,
  filterLearningActivityByLanguage,
  computeLanguageProgressSummary,
  generateActionableRecommendations,
  type InsightAttempt,
  type InsightExerciseMeta,
  type InsightLessonMeta,
  type InsightLessonProgress,
} from '../lib/learningInsights'

export function LearningInsights({
  languageCode,
  enrolledLanguages,
  onNavigate,
}: {
  languageCode: string
  enrolledLanguages: { code: string; name: string }[]
  onNavigate: (page: 'learning-paths' | 'review', exerciseId?: string) => void
}) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempts, setAttempts] = useState<InsightAttempt[]>([])
  const [lessonProgress, setLessonProgress] = useState<InsightLessonProgress[]>([])
  const [lessons, setLessons] = useState<InsightLessonMeta[]>([])
  const [exercisesById, setExercisesById] = useState<Record<string, InsightExerciseMeta>>({})
  const [learningVocabCount, setLearningVocabCount] = useState(0)
  const [historySearch, setHistorySearch] = useState('')
  const [selectedActivityDate, setSelectedActivityDate] = useState<string | null>(null)
  const loadRequestId = useRef(0)

  const loadInsights = useCallback(async () => {
    const requestId = ++loadRequestId.current
    if (!supabase) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [
        { data: attemptsData, error: attemptsError },
        { data: progressData, error: progressError },
        { data: lessonsData, error: lessonsError },
        { data: modulesData, error: modulesError },
        { data: moduleLessonsData, error: moduleLessonsError },
        { data: exercisesData, error: exercisesError },
        { data: vocabProgressData, error: vocabProgressError },
      ] = await Promise.all([
        supabase
          .from('lesson_attempts')
          .select('exercise_id, is_correct, created_at:attempted_at')
          .gte('attempted_at', new Date(Date.now() - 183 * 24 * 60 * 60 * 1000).toISOString())
          .order('attempted_at', { ascending: false })
          .limit(2000),
        supabase
          .from('lesson_progress')
          .select('lesson_id, status, completed_at'),
        supabase
          .from('lessons')
          .select('id, title, language_code')
          .eq('is_published', true),
        supabase
          .from('curriculum_modules')
          .select('id, title, stage_code, language_code'),
        supabase
          .from('curriculum_module_lessons')
          .select('lesson_id, module_id, sort_order')
          .order('sort_order'),
        supabase
          .from('lesson_exercises')
          .select('id, lesson_id, exercise_type, prompt'),
        supabase
          .from('vocabulary_progress')
          .select('status, vocabulary_items!inner(language_code)')
          .eq('status', 'learning')
          .eq('vocabulary_items.language_code', languageCode),
      ])

      if (requestId !== loadRequestId.current) return

      if (attemptsError || progressError || lessonsError || modulesError || moduleLessonsError || exercisesError || vocabProgressError) {
        setError('We could not load your learning insights. Please refresh and try again.')
        return
      }

      const moduleMap = new Map<string, { title: string; stage_code: string | null; language_code: string }>()
      for (const m of (modulesData ?? []) as { id: string; title: string; stage_code: string | null; language_code: string }[]) {
        moduleMap.set(m.id, { title: m.title, stage_code: m.stage_code, language_code: m.language_code })
      }

      const moduleLinksByLesson = new Map<string, { module_id: string }[]>()
      for (const link of (moduleLessonsData ?? []) as { lesson_id: string; module_id: string }[]) {
        const links = moduleLinksByLesson.get(link.lesson_id) ?? []
        links.push({ module_id: link.module_id })
        moduleLinksByLesson.set(link.lesson_id, links)
      }

      const mappedLessons: InsightLessonMeta[] = ((lessonsData ?? []) as {
        id: string
        title: string
        language_code: string
      }[]).map((lesson) => {
        const moduleLink = (moduleLinksByLesson.get(lesson.id) ?? []).find((link) =>
          moduleMap.get(link.module_id)?.language_code === lesson.language_code,
        )
        const module = moduleLink ? moduleMap.get(moduleLink.module_id) : undefined
        return {
          id: lesson.id,
          title: lesson.title,
          language_code: lesson.language_code,
          module_id: moduleLink?.module_id ?? null,
          module_title: module?.title ?? null,
          stage_code: module?.stage_code ?? null,
        }
      })

      const exMap: Record<string, InsightExerciseMeta> = {}
      for (const ex of (exercisesData ?? []) as InsightExerciseMeta[]) {
        exMap[ex.id] = ex
      }

      setAttempts((attemptsData ?? []) as InsightAttempt[])
      setLessonProgress(((progressData ?? []) as { lesson_id: string; status: string; completed_at: string | null }[]).map((progress) => ({
        lesson_id: progress.lesson_id,
        completed: progress.status === 'completed',
        completed_at: progress.completed_at,
      })) as InsightLessonProgress[])
      setLessons(mappedLessons)
      setExercisesById(exMap)
      setLearningVocabCount((vocabProgressData ?? []).length)
    } catch {
      if (requestId === loadRequestId.current) {
        setError('We could not load your learning insights. Please refresh and try again.')
      }
    } finally {
      if (requestId === loadRequestId.current) {
        setLoading(false)
      }
    }
  }, [languageCode])

  useEffect(() => {
    void loadInsights()
  }, [loadInsights])

  useEffect(() => {
    const refresh = () => void loadInsights()
    window.addEventListener('linguanest:activity-updated', refresh)
    return () => window.removeEventListener('linguanest:activity-updated', refresh)
  }, [loadInsights])

  const lessonsById = useMemo(() => {
    const map: Record<string, InsightLessonMeta> = {}
    for (const l of lessons) map[l.id] = l
    return map
  }, [lessons])

  const languageActivity = useMemo(
    () => filterLearningActivityByLanguage(languageCode, attempts, lessonProgress, exercisesById, lessonsById),
    [languageCode, attempts, lessonProgress, exercisesById, lessonsById],
  )

  const consistency = useMemo(
    () => computeConsistencyMetrics(languageActivity.attempts, languageActivity.lessonProgress),
    [languageActivity],
  )

  const languageSummaries = useMemo(
    () => computeLanguageProgressSummary(enrolledLanguages, lessons, lessonProgress, attempts, exercisesById),
    [enrolledLanguages, lessons, lessonProgress, attempts, exercisesById],
  )

  const activeLanguageSummary = useMemo(
    () => languageSummaries.find((s) => s.languageCode === languageCode) ?? languageSummaries[0] ?? null,
    [languageSummaries, languageCode],
  )

  const activityCalendar = useMemo(() => buildActivityCalendar({
    languageCode,
    attempts,
    lessonProgress,
    exercisesById,
    lessonsById,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  }), [languageCode, attempts, lessonProgress, exercisesById, lessonsById])

  const selectedActivityDay = activityCalendar.days.find(day => day.date === selectedActivityDate)
    ?? [...activityCalendar.days].reverse().find(day => day.activityCount > 0)
    ?? activityCalendar.days[activityCalendar.days.length - 1]
  const activityWeeks = Array.from({ length: 26 }, (_, index) => activityCalendar.days.slice(index * 7, index * 7 + 7))
  const strengths = useMemo(
    () => analyzeExerciseStrengths(attempts, exercisesById),
    [attempts, exercisesById],
  )

  const historyItems = useMemo(
    () => buildLearningHistory(attempts, lessonProgress, exercisesById, lessonsById, historySearch),
    [attempts, lessonProgress, exercisesById, lessonsById, historySearch],
  )

  const recommendations = useMemo(
    () =>
      generateActionableRecommendations({
        languageSummary: activeLanguageSummary,
        strengths,
        learningVocabCount,
      }),
    [activeLanguageSummary, strengths, learningVocabCount],
  )

  const maxWeekdayCount = Math.max(1, ...consistency.weeklyPattern.map((w) => w.count))

  return (
    <section id="learning-insights" className="mt-10 border-2 border-[#1E1B4B] bg-white p-6 shadow-[8px_8px_0_0_#1E1B4B] sm:p-8">
      <div className="border-b-2 border-[#D4CCF7] pb-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Learning Insights &amp; Progress Intelligence</p>
        <h2 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B] sm:text-3xl">
          How your learning is progressing
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4C477A]">
          Computed from your actual recorded attempts, completed lessons, and vocabulary progress.
        </p>
      </div>

      {loading ? (
        <div className="mt-6 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-6 text-sm font-semibold text-[#4C477A]">
          Analyzing your learning history…
        </div>
      ) : error ? (
        <div className="mt-6 border-2 border-[#1E1B4B] bg-[#FEF2F2] p-6 text-sm font-semibold text-[#991B1B]">
          {error}
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          <section aria-labelledby="activity-calendar-heading" className="border-t-2 border-[#D4CCF7] pt-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5"><CalendarBlank size={22} weight="bold" className="text-[#834DFB]" /><h3 id="activity-calendar-heading" className="font-display text-xl font-semibold text-[#1E1B4B]">Learning activity calendar</h3></div>
                <p className="mt-1 text-sm text-[#4C477A]">A 26-week view of your recorded practice and completed lessons in {activeLanguageSummary?.languageName ?? languageCode.toUpperCase()}.</p>
              </div>
              <div className="flex gap-5 text-sm">
                <div><p className="text-xs font-bold uppercase tracking-wider text-[#4C477A]">Active days</p><p className="mt-1 font-mono text-xl font-bold text-[#1E1B4B]">{activityCalendar.activeDays}</p></div>
                <div><p className="text-xs font-bold uppercase tracking-wider text-[#4C477A]">Activities</p><p className="mt-1 font-mono text-xl font-bold text-[#1E1B4B]">{activityCalendar.totalActivities}</p></div>
              </div>
            </div>
            <div className="mt-5 overflow-x-auto border-2 border-[#1E1B4B] bg-white p-4">
              <div className="min-w-[660px]">
                <div className="grid grid-cols-[24px_minmax(0,1fr)] gap-2">
                  <div className="grid grid-rows-7 gap-1 pt-5 text-[10px] font-semibold text-[#4C477A]">
                    <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
                  </div>
                  <div>
                    <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1 pb-2">
                      {activityWeeks.map((week, index) => {
                        const firstDay = week[0]
                        const month = firstDay ? new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' }).format(new Date(firstDay.date + 'T12:00:00Z')) : ''
                        const previousFirst = activityWeeks[index - 1]?.[0]
                        const previousMonth = previousFirst ? new Date(previousFirst.date + 'T12:00:00Z').getUTCMonth() : -1
                        return <span key={index} className="overflow-visible whitespace-nowrap text-[10px] font-semibold text-[#4C477A]">{firstDay && new Date(firstDay.date + 'T12:00:00Z').getUTCMonth() !== previousMonth ? month : ''}</span>
                      })}
                    </div>
                    <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1">
                      {activityWeeks.map((week, weekIndex) => <div key={weekIndex} className="grid grid-rows-7 gap-1">
                        {Array.from({ length: 7 }, (_, dayIndex) => {
                          const day = week[dayIndex]
                          if (!day) return <span key={dayIndex} className="aspect-square" aria-hidden="true" />
                          const intensity = day.activityCount === 0 ? 'bg-white border-[#D4CCF7]' : day.activityCount === 1 ? 'bg-[#EDE9FE] border-[#C4B5FD]' : day.activityCount <= 3 ? 'bg-[#BFAAFF] border-[#A78BFA]' : 'bg-[#834DFB] border-[#6D28D9]'
                          const selected = selectedActivityDay?.date === day.date
                          const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day.date + 'T12:00:00Z'))
                          return <button key={day.date} type="button" onClick={() => setSelectedActivityDate(day.date)} title={`${dateLabel}: ${day.activityCount} recorded activities`} aria-label={`${dateLabel}: ${day.activityCount} recorded activities`} aria-pressed={selected} className={`aspect-square min-w-0 border transition hover:border-[#1E1B4B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#834DFB] ${intensity} ${selected ? 'ring-2 ring-[#1E1B4B] ring-offset-1' : ''}`} />
                        })}
                      </div>)}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4CCF7] pt-3">
                  <p className="text-[11px] text-[#4C477A]">Each square represents one day. Select a day to inspect its activity.</p>
                  <div className="flex items-center gap-2 text-[10px] font-semibold text-[#4C477A]"><span>Less</span><span className="size-3 border border-[#D4CCF7] bg-white"/><span className="size-3 border border-[#C4B5FD] bg-[#EDE9FE]"/><span className="size-3 border border-[#A78BFA] bg-[#BFAAFF]"/><span className="size-3 border border-[#6D28D9] bg-[#834DFB]"/><span>More</span></div>
                </div>
              </div>
            </div>
            {selectedActivityDay && <div className="mt-4 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Selected day</p><h4 className="mt-1 font-display text-lg font-semibold text-[#1E1B4B]">{new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(selectedActivityDay.date + 'T12:00:00Z'))}</h4></div>
                <span className="font-mono text-sm font-bold text-[#1E1B4B]">{selectedActivityDay.activityCount} {selectedActivityDay.activityCount === 1 ? 'activity' : 'activities'}</span>
              </div>
              {selectedActivityDay.activityCount === 0 ? <p className="mt-3 text-sm text-[#4C477A]">No recorded lesson practice or lesson completions on this day.</p> : <>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold"><span className="border border-[#D4CCF7] bg-white px-3 py-1.5 text-[#1E1B4B]">{selectedActivityDay.attempts} exercise attempts</span><span className="border border-[#D4CCF7] bg-white px-3 py-1.5 text-[#1E1B4B]">{selectedActivityDay.lessonsCompleted} lessons completed</span></div>
                <ul className="mt-3 divide-y divide-[#D4CCF7]">
                  {selectedActivityDay.events.map(event => <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span className="min-w-0 flex-1 text-[#1E1B4B]">{event.kind === 'lesson_completed' ? 'Completed: ' : 'Practice: '}{event.title}</span>{event.kind === 'exercise_attempt' && <span className={`text-xs font-bold ${event.isCorrect ? 'text-[#166534]' : 'text-[#991B1B]'}`}>{event.isCorrect ? 'Correct' : 'Needs review'}</span>}</li>)}
                </ul>
              </>}
            </div>}
            <p className="mt-3 text-xs leading-5 text-[#4C477A]">Activity is counted from saved exercise attempts and completed lessons. The calendar uses your device time zone and does not count page visits or unsubmitted practice.</p>
          </section>

          {/* 1. Learning Consistency */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CalendarCheck size={22} weight="bold" className="text-[#834DFB]" />
                <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Learning Consistency</h3>
              </div>
              {!consistency.hasSufficientData && (
                <span className="border border-[#1E1B4B] bg-[#F5F3FF] px-3 py-1 text-xs font-bold text-[#4C477A]">
                  Early history · Keep practicing for fuller trends
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-4">
              <div className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Total active days</p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">{consistency.activeDaysCount}</p>
              </div>
              <div className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Active last 7 days</p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">{consistency.activeDaysLast7}</p>
              </div>
              <div className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Active last 30 days</p>
                <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">{consistency.activeDaysLast30}</p>
              </div>
              <div className="border-2 border-[#1E1B4B] bg-white p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Weekly pattern</p>
                <div className="mt-3 flex items-end gap-1.5" aria-label="Weekly activity pattern">
                  {consistency.weeklyPattern.map((item) => {
                    const heightPct = Math.round((item.count / maxWeekdayCount) * 100)
                    return (
                      <div key={item.day} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-10 w-full items-end bg-[#F5F3FF]">
                          <div
                            className="w-full bg-[#834DFB]"
                            style={{ height: `${item.count > 0 ? Math.max(18, heightPct) : 0}%` }}
                            title={`${item.day}: ${item.count} recorded activities`}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-bold text-[#4C477A]">{item.day[0]}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Language-Wise Progress */}
          <div className="border-t-2 border-[#D4CCF7] pt-6">
            <div className="flex items-center gap-2.5">
              <Compass size={22} weight="bold" className="text-[#834DFB]" />
              <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Language-Wise Progress</h3>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {languageSummaries.map((lang) => (
                <div key={lang.languageCode} className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-lg font-semibold text-[#1E1B4B]">{lang.languageName}</p>
                    <span className="border-2 border-[#1E1B4B] bg-[#F0E100] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#1E1B4B]">
                      {lang.completionPercent === null ? '—' : `${lang.completionPercent}%`}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#4C477A]">
                    {lang.completedLessons} of {lang.availableLessons} available lessons completed
                  </p>
                  <div className="mt-2 h-2.5 w-full border border-[#1E1B4B] bg-white">
                    <div
                      className="h-full bg-[#834DFB]"
                      style={{ width: `${lang.completionPercent ?? 0}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-[#4C477A]">
                    Current focus: <span className="font-semibold text-[#1E1B4B]">{lang.currentStageAndModule}</span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#4C477A]">
                    {lang.recentAttemptsCount} attempts · {lang.needsAttentionCount} items needing attention
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Strengths & Improvement Areas */}
          <div className="border-t-2 border-[#D4CCF7] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ChartBar size={22} weight="bold" className="text-[#834DFB]" />
                <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Strengths &amp; Improvement Areas</h3>
              </div>
              {strengths.improvingTypes.length > 0 && (
                <span className="inline-flex items-center gap-1.5 border border-[#1E1B4B] bg-[#F0E100] px-3 py-1 text-xs font-extrabold text-[#1E1B4B]">
                  <TrendUp size={14} weight="bold" /> Improving: {strengths.improvingTypes.map((t) => t.replace('_', ' ')).join(', ')}
                </span>
              )}
            </div>

            {strengths.byType.length === 0 ? (
              <p className="mt-4 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-5 text-sm text-[#4C477A]">
                Complete exercises to see accuracy by exercise type. At least 3 attempts per type are required before drawing conclusions.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {strengths.byType.map((item) => (
                  <div key={item.exerciseType} className="border-2 border-[#1E1B4B] bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold capitalize text-[#1E1B4B]">
                        {item.exerciseType.replace('_', ' ')}
                      </p>
                      <span className={`border border-[#1E1B4B] px-2 py-0.5 text-[11px] font-extrabold uppercase ${
                        item.status === 'strong'
                          ? 'bg-[#ECFDF5] text-[#065F46]'
                          : item.status === 'weak'
                            ? 'bg-[#FEF2F2] text-[#991B1B]'
                            : item.status === 'insufficient_data'
                              ? 'bg-[#F5F3FF] text-[#4C477A]'
                              : 'bg-[#F0E100] text-[#1E1B4B]'
                      }`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xl font-bold text-[#1E1B4B]">
                      {item.accuracyPercent === null ? '—' : `${item.accuracyPercent}%`}
                    </p>
                    <p className="mt-1 text-xs text-[#4C477A]">
                      {item.correctAttempts} / {item.totalAttempts} attempts
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. Actionable Recommendations */}
          {recommendations.length > 0 && (
            <div className="border-t-2 border-[#D4CCF7] pt-6">
              <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Recommended Next Steps</h3>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {recommendations.map((rec) => (
                  <div key={rec.id} className="flex flex-col justify-between border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5">
                    <div>
                      <p className="font-bold text-[#1E1B4B]">{rec.title}</p>
                      <p className="mt-1.5 text-sm leading-6 text-[#4C477A]">{rec.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(rec.href === '#review-center' ? 'review' : 'learning-paths')}
                      className="mt-4 inline-flex w-fit items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#6D28D9]"
                    >
                      {rec.actionLabel} <ArrowRight size={14} weight="bold" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Searchable Learning History */}
          <div className="border-t-2 border-[#D4CCF7] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ClockCounterClockwise size={22} weight="bold" className="text-[#834DFB]" />
                <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Recent Learning History</h3>
              </div>
              <div className="relative w-full sm:w-64">
                <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4C477A]" />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search lessons or prompts…"
                  aria-label="Search learning history"
                  className="w-full border-2 border-[#1E1B4B] bg-white py-2 pl-9 pr-3 text-sm font-semibold text-[#1E1B4B] outline-none focus:border-[#834DFB]"
                />
              </div>
            </div>

            {historyItems.length === 0 ? (
              <p className="mt-4 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-5 text-sm text-[#4C477A]">
                No matching learning history found.
              </p>
            ) : (
              <div className="mt-4 divide-y-2 divide-[#1E1B4B] border-2 border-[#1E1B4B] bg-white">
                {historyItems.slice(0, 10).map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#1E1B4B]" dir="auto">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#4C477A]">{item.subtitle}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {typeof item.isCorrect === 'boolean' && (
                        <span className={`border border-[#1E1B4B] px-2 py-0.5 text-[11px] font-extrabold uppercase ${item.isCorrect ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-[#FEF2F2] text-[#991B1B]'}`}>
                          {item.isCorrect ? 'Correct' : 'Missed'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onNavigate(item.isCorrect === false ? 'review' : 'learning-paths', item.isCorrect === false ? item.id.replace(/^attempt-/, '').replace(/-\\d+$/, '') : undefined)}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB] hover:underline"
                      >
                        Open →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
