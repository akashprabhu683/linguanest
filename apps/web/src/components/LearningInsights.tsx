import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRightIcon as ArrowRight,
  CalendarCheckIcon as CalendarCheck,
  ChartBarIcon as ChartBar,
  ClockCounterClockwiseIcon as ClockCounterClockwise,
  CompassIcon as Compass,
  MagnifyingGlassIcon as MagnifyingGlass,
  TrendUpIcon as TrendUp,
} from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import {
  analyzeExerciseStrengths,
  buildLearningHistory,
  computeConsistencyMetrics,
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
}: {
  languageCode: string
  enrolledLanguages: { code: string; name: string }[]
}) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempts, setAttempts] = useState<InsightAttempt[]>([])
  const [lessonProgress, setLessonProgress] = useState<InsightLessonProgress[]>([])
  const [lessons, setLessons] = useState<InsightLessonMeta[]>([])
  const [exercisesById, setExercisesById] = useState<Record<string, InsightExerciseMeta>>({})
  const [learningVocabCount, setLearningVocabCount] = useState(0)
  const [historySearch, setHistorySearch] = useState('')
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
        { data: exercisesData, error: exercisesError },
        { data: vocabProgressData, error: vocabProgressError },
      ] = await Promise.all([
        supabase
          .from('lesson_attempts')
          .select('exercise_id, is_correct, created_at')
          .order('created_at', { ascending: false })
          .limit(500),
        supabase
          .from('lesson_progress')
          .select('lesson_id, completed, completed_at'),
        supabase
          .from('lessons')
          .select('id, title, language_code, module_id')
          .eq('is_published', true),
        supabase
          .from('learning_modules')
          .select('id, title, stage_code'),
        supabase
          .from('lesson_exercises')
          .select('id, lesson_id, exercise_type, prompt'),
        supabase
          .from('vocabulary_progress')
          .select('status')
          .eq('status', 'learning'),
      ])

      if (requestId !== loadRequestId.current) return

      if (attemptsError || progressError || lessonsError || modulesError || exercisesError || vocabProgressError) {
        setError('We could not load your learning insights. Please refresh and try again.')
        return
      }

      const moduleMap = new Map<string, { title: string; stage_code: string | null }>()
      for (const m of (modulesData ?? []) as { id: string; title: string; stage_code: string | null }[]) {
        moduleMap.set(m.id, { title: m.title, stage_code: m.stage_code })
      }

      const mappedLessons: InsightLessonMeta[] = ((lessonsData ?? []) as {
        id: string
        title: string
        language_code: string
        module_id: string | null
      }[]).map((l) => {
        const mod = l.module_id ? moduleMap.get(l.module_id) : undefined
        return {
          id: l.id,
          title: l.title,
          language_code: l.language_code,
          module_id: l.module_id,
          module_title: mod?.title ?? null,
          stage_code: mod?.stage_code ?? null,
        }
      })

      const exMap: Record<string, InsightExerciseMeta> = {}
      for (const ex of (exercisesData ?? []) as InsightExerciseMeta[]) {
        exMap[ex.id] = ex
      }

      setAttempts((attemptsData ?? []) as InsightAttempt[])
      setLessonProgress((progressData ?? []) as InsightLessonProgress[])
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
  }, [])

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

  const consistency = useMemo(
    () => computeConsistencyMetrics(attempts, lessonProgress),
    [attempts, lessonProgress],
  )

  const languageSummaries = useMemo(
    () => computeLanguageProgressSummary(enrolledLanguages, lessons, lessonProgress, attempts, exercisesById),
    [enrolledLanguages, lessons, lessonProgress, attempts, exercisesById],
  )

  const activeLanguageSummary = useMemo(
    () => languageSummaries.find((s) => s.languageCode === languageCode) ?? languageSummaries[0] ?? null,
    [languageSummaries, languageCode],
  )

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
                    <a
                      href={rec.href}
                      className="mt-4 inline-flex w-fit items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#6D28D9]"
                    >
                      {rec.actionLabel} <ArrowRight size={14} weight="bold" />
                    </a>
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
                      <a
                        href={item.href}
                        className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB] hover:underline"
                      >
                        Open →
                      </a>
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
