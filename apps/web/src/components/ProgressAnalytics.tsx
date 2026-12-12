import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpenTextIcon as BookOpenText, ChartLineUpIcon as ChartLineUp, CheckCircleIcon as CheckCircle, TargetIcon as Target } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type AnalyticsSummary = {
  total_lessons: number
  completed_lessons: number
  completion_percent: number | null
  total_attempts: number
  correct_attempts: number
  accuracy_percent: number | null
  vocabulary_reviewed: number
  vocabulary_known: number
  vocabulary_review_count: number
}
type CategoryPerformance = {
  category_code: string
  category_name: string
  total_attempts: number
  correct_attempts: number
  accuracy_percent: number | null
}
type DailyActivity = {
  date: string
  attempts: number
  correct_attempts: number
  completed_lessons: number
  activity_count: number
}
type WeeklyActivity = {
  week_start: string
  attempts: number
  correct_attempts: number
  completed_lessons: number
  activity_count: number
}
type AnalyticsData = {
  language_code: string
  summary: AnalyticsSummary
  category_performance: CategoryPerformance[]
  daily_activity: DailyActivity[]
  weekly_activity: WeeklyActivity[]
}

function percent(value: number | null): string {
  return value === null ? '—' : String(value) + '%'
}
function shortDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(value + 'T12:00:00'))
}
function shortWeek(value: string): string {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(new Date(value + 'T12:00:00'))
}

export function ProgressAnalytics({ languageCode }: { languageCode: string }) {
  const { showError } = useToast()
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(Boolean(languageCode))
  const loadRequestId = useRef(0)

  const loadAnalytics = useCallback(async (showSpinner = true) => {
    const requestId = ++loadRequestId.current
    if (!languageCode || !supabase) {
      setAnalytics(null)
      setLoading(false)
      return
    }
    if (showSpinner) setLoading(true)
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      const { data, error } = await supabase.rpc('get_learning_analytics', {
        p_language_code: languageCode,
        p_timezone: timezone,
      })
      if (requestId !== loadRequestId.current) return
      if (error) {
        setAnalytics(null)
        showError('We couldn’t load your learning analytics. Refresh the page and try again.', 'progress-analytics', 'Progress analytics')
      } else {
        setAnalytics(data as unknown as AnalyticsData)
      }
    } catch {
      if (requestId === loadRequestId.current) {
        setAnalytics(null)
        showError('We couldn’t load your learning analytics. Refresh the page and try again.', 'progress-analytics', 'Progress analytics')
      }
    } finally {
      if (requestId === loadRequestId.current) setLoading(false)
    }
  }, [languageCode, showError])

  useEffect(() => {
    setAnalytics(null)
    void loadAnalytics(true)
    const onActivity = () => { void loadAnalytics(false) }
    window.addEventListener('linguanest:activity-updated', onActivity)
    return () => {
      loadRequestId.current += 1
      window.removeEventListener('linguanest:activity-updated', onActivity)
    }
  }, [loadAnalytics])

  const dailyMaximum = useMemo(
    () => Math.max(1, ...(analytics?.daily_activity.map((day) => day.activity_count) ?? [])),
    [analytics],
  )
  const weeklyMaximum = useMemo(
    () => Math.max(1, ...(analytics?.weekly_activity.map((week) => week.activity_count) ?? [])),
    [analytics],
  )

  if (!languageCode) return null

  return (
    <section id="progress-analytics" tabIndex={-1} className="mt-8 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Progress analytics</p>
        <h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Your learning progress</h2>
        <p className="mt-1 text-sm text-[#4C477A]">A language-specific view of your lessons, quiz results and practice activity.</p>
      </div>
      {loading ? (
        <div className="border-2 border-[#1E1B4B] bg-white p-6 text-sm font-medium text-[#4C477A]">Calculating your progress…</div>
      ) : !analytics ? (
        <div className="border-2 border-[#1E1B4B] bg-white p-6 text-sm font-medium text-[#4C477A]">Progress analytics are temporarily unavailable.</div>
      ) : (
        <>
          <div className="grid divide-y-2 divide-[#1E1B4B] border-2 border-[#1E1B4B] bg-white sm:grid-cols-2 sm:divide-x-2 sm:divide-y-0 xl:grid-cols-4">
            <article className="p-5">
              <div className="flex items-center justify-between"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Lessons completed</p><BookOpenText size={20} className="text-[#834DFB]" /></div>
              <p className="mt-4 font-mono text-2xl font-bold text-[#1E1B4B]">{analytics.summary.completed_lessons}<span className="ml-1 text-base font-medium text-[#666194]">/ {analytics.summary.total_lessons}</span></p>
              <p className="mt-1 text-xs text-[#4C477A]">{percent(analytics.summary.completion_percent)} of published lessons</p>
            </article>
            <article className="p-5 sm:border-t-0">
              <div className="flex items-center justify-between"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Quiz accuracy</p><Target size={20} className="text-[#834DFB]" /></div>
              <p className="mt-4 font-mono text-2xl font-bold text-[#1E1B4B]">{percent(analytics.summary.accuracy_percent)}</p>
              <p className="mt-1 text-xs text-[#4C477A]">{analytics.summary.correct_attempts} correct out of {analytics.summary.total_attempts} attempts</p>
            </article>
            <article className="p-5 xl:border-t-0 sm:border-t-2 sm:border-[#1E1B4B]">
              <div className="flex items-center justify-between"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Practice attempts</p><ChartLineUp size={20} className="text-[#834DFB]" /></div>
              <p className="mt-4 font-mono text-2xl font-bold text-[#1E1B4B]">{analytics.summary.total_attempts}</p>
              <p className="mt-1 text-xs text-[#4C477A]">Recorded exercise submissions</p>
            </article>
            <article className="p-5 xl:border-t-0 sm:border-t-2 sm:border-[#1E1B4B]">
              <div className="flex items-center justify-between"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Vocabulary known</p><CheckCircle size={20} className="text-[#834DFB]" /></div>
              <p className="mt-4 font-mono text-2xl font-bold text-[#1E1B4B]">{analytics.summary.vocabulary_known}<span className="ml-1 text-base font-medium text-[#666194]">/ {analytics.summary.vocabulary_reviewed}</span></p>
              <p className="mt-1 text-xs text-[#4C477A]">{analytics.summary.vocabulary_review_count} total review actions</p>
            </article>
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <section className="border-2 border-[#1E1B4B] bg-white p-6">
              <div className="flex items-center justify-between gap-3 border-b border-[#D4CCF7] pb-4"><div><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Category performance</h3><p className="mt-1 text-xs text-[#4C477A]">Accuracy from submitted exercises</p></div><ChartLineUp size={22} className="text-[#834DFB]" /></div>
              <div className="mt-5 space-y-5">
                {analytics.category_performance.map((category) => (
                  <div key={category.category_code}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-bold text-[#1E1B4B]">{category.category_name}</span><span className="font-mono text-xs font-semibold text-[#4C477A]">{category.total_attempts ? percent(category.accuracy_percent) + ' · ' + category.total_attempts + ' attempts' : 'No attempts yet'}</span></div>
                    <div className="h-2.5 overflow-hidden border border-[#D4CCF7] bg-[#F5F3FF]"><div className="h-full bg-[#834DFB] transition-all" style={{ width: String(category.accuracy_percent ?? 0) + '%' }} /></div>
                  </div>
                ))}
              </div>
            </section>
            <section className="border-2 border-[#1E1B4B] bg-white p-6">
              <div className="border-b border-[#D4CCF7] pb-4"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Daily activity</h3><p className="mt-1 text-xs text-[#4C477A]">Last seven days · attempts and lesson completions</p></div>
              <div className="mt-6 flex h-32 items-end justify-between gap-2">
                {analytics.daily_activity.map((day) => (
                  <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                    <span className="font-mono text-xs font-bold text-[#1E1B4B]">{day.activity_count || ''}</span>
                    <div className="flex h-24 w-full items-end justify-center border border-[#D4CCF7] bg-[#F5F3FF]"><div className="w-full max-w-8 bg-[#834DFB]" style={{ height: String(day.activity_count ? Math.max(8, day.activity_count / dailyMaximum * 100) : 3) + '%' }} /></div>
                    <span className="text-[11px] font-semibold text-[#4C477A]">{shortDate(day.date)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs text-[#4C477A]">An active day records at least one lesson exercise attempt or lesson completion.</p>
            </section>
          </div>
          <section className="border-2 border-[#1E1B4B] bg-white p-6">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#D4CCF7] pb-4">
              <div><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Weekly activity</h3><p className="mt-1 text-xs text-[#4C477A]">Current week and previous three weeks · includes today’s activity</p></div>
              <p className="border border-[#D4CCF7] bg-[#F5F3FF] px-3 py-2 text-xs font-bold text-[#1E1B4B]">Today: <span className="font-mono">{analytics.daily_activity[analytics.daily_activity.length - 1]?.activity_count ?? 0}</span> activities</p>
            </div>
            <div className="mt-5 space-y-4">
              {analytics.weekly_activity.map((week) => (
                <div key={week.week_start} className="grid grid-cols-[90px_minmax(0,1fr)_48px] items-center gap-3 text-sm">
                  <span className="text-xs font-semibold text-[#4C477A]">{shortWeek(week.week_start)}</span>
                  <div className="h-3 overflow-hidden border border-[#D4CCF7] bg-[#F5F3FF]"><div className="h-full bg-[#834DFB]" style={{ width: String(week.activity_count ? week.activity_count / weeklyMaximum * 100 : 0) + '%' }} /></div>
                  <span className="text-right font-mono text-xs font-bold text-[#1E1B4B]">{week.activity_count}</span>
                </div>
              ))}
            </div>
          </section>
          <p className="text-xs leading-5 text-[#4C477A]">Activity charts include lesson exercise attempts and completed lessons. Vocabulary review totals are shown separately because individual vocabulary review events are not currently stored.</p>
        </>
      )}
    </section>
  )
}
