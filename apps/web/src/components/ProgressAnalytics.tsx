import { useEffect, useMemo, useState } from 'react'
import { BookOpenText, ChartLineUp, CheckCircle, Target } from '@phosphor-icons/react'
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

  useEffect(() => {
    if (!languageCode || !supabase) {
      setAnalytics(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setAnalytics(null)
    setLoading(true)
    async function loadAnalytics() {
      try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        const { data, error } = await supabase!.rpc('get_learning_analytics', {
          p_language_code: languageCode,
          p_timezone: timezone,
        })
        if (cancelled) return
        if (error) {
          setAnalytics(null)
          showError('We couldn’t load your learning analytics. Refresh the page and try again.', 'progress-analytics', 'Progress analytics')
        } else {
          setAnalytics(data as unknown as AnalyticsData)
        }
      } catch {
        if (!cancelled) {
          setAnalytics(null)
          showError('We couldn’t load your learning analytics. Refresh the page and try again.', 'progress-analytics', 'Progress analytics')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadAnalytics()
    return () => { cancelled = true }
  }, [languageCode, showError])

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
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B73]">Progress analytics</p>
        <h2 className="mt-1 text-2xl font-bold">Your learning progress</h2>
        <p className="mt-1 text-sm text-[#7a8983]">A language-specific view of your lessons, quiz results and practice activity.</p>
      </div>
      {loading ? (
        <div className="rounded-2xl border border-[#e5ebe4] bg-white p-6 text-sm text-[#71817b]">Calculating your progress…</div>
      ) : !analytics ? (
        <div className="rounded-2xl border border-[#e5ebe4] bg-white p-6 text-sm text-[#71817b]">Progress analytics are temporarily unavailable.</div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between"><p className="text-sm font-semibold text-[#667873]">Lessons completed</p><BookOpenText size={21} className="text-[#176B73]" /></div>
              <p className="mt-4 text-2xl font-bold">{analytics.summary.completed_lessons}<span className="ml-1 text-base font-medium text-[#8a9993]">/ {analytics.summary.total_lessons}</span></p>
              <p className="mt-1 text-xs text-[#8a9993]">{percent(analytics.summary.completion_percent)} of published lessons</p>
            </article>
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between"><p className="text-sm font-semibold text-[#667873]">Quiz accuracy</p><Target size={21} className="text-[#176B73]" /></div>
              <p className="mt-4 text-2xl font-bold">{percent(analytics.summary.accuracy_percent)}</p>
              <p className="mt-1 text-xs text-[#8a9993]">{analytics.summary.correct_attempts} correct out of {analytics.summary.total_attempts} attempts</p>
            </article>
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between"><p className="text-sm font-semibold text-[#667873]">Practice attempts</p><ChartLineUp size={21} className="text-[#176B73]" /></div>
              <p className="mt-4 text-2xl font-bold">{analytics.summary.total_attempts}</p>
              <p className="mt-1 text-xs text-[#8a9993]">Recorded exercise submissions</p>
            </article>
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between"><p className="text-sm font-semibold text-[#667873]">Vocabulary known</p><CheckCircle size={21} className="text-[#176B73]" /></div>
              <p className="mt-4 text-2xl font-bold">{analytics.summary.vocabulary_known}<span className="ml-1 text-base font-medium text-[#8a9993]">/ {analytics.summary.vocabulary_reviewed}</span></p>
              <p className="mt-1 text-xs text-[#8a9993]">{analytics.summary.vocabulary_review_count} total review actions</p>
            </article>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-3xl border border-[#e5ebe4] bg-white p-6">
              <div className="flex items-center justify-between gap-3"><div><h3 className="font-bold">Category performance</h3><p className="mt-1 text-xs text-[#8a9993]">Accuracy from submitted exercises</p></div><ChartLineUp size={22} className="text-[#176B73]" /></div>
              <div className="mt-5 space-y-5">
                {analytics.category_performance.map((category) => (
                  <div key={category.category_code}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-semibold">{category.category_name}</span><span className="text-xs text-[#71817b]">{category.total_attempts ? percent(category.accuracy_percent) + ' · ' + category.total_attempts + ' attempts' : 'No attempts yet'}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#edf1ec]"><div className="h-full rounded-full bg-[#176B73] transition-all" style={{ width: String(category.accuracy_percent ?? 0) + '%' }} /></div>
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-3xl border border-[#e5ebe4] bg-white p-6">
              <div><h3 className="font-bold">Daily activity</h3><p className="mt-1 text-xs text-[#8a9993]">Last seven days · attempts and lesson completions</p></div>
              <div className="mt-6 flex h-32 items-end justify-between gap-2">
                {analytics.daily_activity.map((day) => (
                  <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-xs font-semibold text-[#526a65]">{day.activity_count || ''}</span>
                    <div className="flex h-24 w-full items-end justify-center rounded-t-lg bg-[#f2f5ef]"><div className="w-full max-w-8 rounded-t-md bg-[#176B73]" style={{ height: String(day.activity_count ? Math.max(8, day.activity_count / dailyMaximum * 100) : 3) + '%' }} /></div>
                    <span className="text-[11px] text-[#83908b]">{shortDate(day.date)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs text-[#8a9993]">An active day records at least one lesson exercise attempt or lesson completion.</p>
            </section>
          </div>
          <section className="rounded-3xl border border-[#e5ebe4] bg-white p-6">
            <div><h3 className="font-bold">Weekly activity</h3><p className="mt-1 text-xs text-[#8a9993]">Current week and previous three weeks</p></div>
            <div className="mt-5 space-y-4">
              {analytics.weekly_activity.map((week) => (
                <div key={week.week_start} className="grid grid-cols-[90px_minmax(0,1fr)_48px] items-center gap-3 text-sm">
                  <span className="text-xs text-[#71817b]">{shortWeek(week.week_start)}</span>
                  <div className="h-3 overflow-hidden rounded-full bg-[#edf1ec]"><div className="h-full rounded-full bg-[#176B73]" style={{ width: String(week.activity_count ? week.activity_count / weeklyMaximum * 100 : 0) + '%' }} /></div>
                  <span className="text-right text-xs font-semibold text-[#526a65]">{week.activity_count}</span>
                </div>
              ))}
            </div>
          </section>
          <p className="text-xs leading-5 text-[#8a9993]">Activity charts include lesson exercise attempts and completed lessons. Vocabulary review totals are shown separately because individual vocabulary review events are not currently stored.</p>
        </>
      )}
    </section>
  )
}
