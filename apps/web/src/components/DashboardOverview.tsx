import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BookOpenTextIcon as BookOpenText,
  FlameIcon as Flame,
  LightningIcon as Lightning,
  TargetIcon as Target,
} from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Overview = {
  language_code: string
  total_lessons: number
  completed_lessons: number
  completion_percent: number
  total_xp: number
  today_xp: number
  daily_goal_xp: number
  daily_goal_percent: number
  streak_days: number
}

type Props = { languageCode: string; languageName: string }

export function DashboardOverview({ languageCode, languageName }: Props) {
  const { showError } = useToast()
  const [overview, setOverview] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(Boolean(languageCode))
  const requestId = useRef(0)

  const loadOverview = useCallback(async () => {
    const currentRequest = ++requestId.current
    if (!supabase || !languageCode) {
      setOverview(null)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      const accessToken = sessionData.session?.access_token
      if (!accessToken) throw new Error('Your session has expired. Sign in again.')

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl.replace(/\\/$/, '')}/dashboard/overview?language_code=${encodeURIComponent(languageCode)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      const payload = await response.json() as { data?: Overview; error?: string }
      if (currentRequest !== requestId.current) return
      if (!response.ok || !payload.data) throw new Error(payload.error || 'Dashboard request failed.')
      setOverview(payload.data)
    } catch {
      if (currentRequest === requestId.current) {
        setOverview(null)
        showError('We couldn’t load your dashboard summary. Refresh the page and try again.', 'dashboard-overview', 'Dashboard')
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false)
    }
  }, [languageCode, showError])

  useEffect(() => {
    setOverview(null)
    void loadOverview()
    const refresh = () => { void loadOverview() }
    window.addEventListener('linguanest:activity-updated', refresh)
    return () => {
      requestId.current += 1
      window.removeEventListener('linguanest:activity-updated', refresh)
    }
  }, [loadOverview])

  return (
    <section aria-labelledby="dashboard-overview-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Your progress at a glance</p>
          <h2 id="dashboard-overview-heading" className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">{languageName} overview</h2>
        </div>
        <p className="text-xs font-semibold text-[#6B668D]">Updates as you learn</p>
      </div>

      {loading ? (
        <div role="status" className="border-2 border-[#1E1B4B] bg-white p-6 text-sm font-semibold text-[#4C477A]">Loading your learning summary…</div>
      ) : !overview ? (
        <div className="border-2 border-[#1E1B4B] bg-white p-6 text-sm text-[#4C477A]">Your dashboard summary is temporarily unavailable.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 border-2 border-[#1E1B4B] bg-white sm:grid-cols-4">
            <article className="border-b-2 border-r-2 border-[#1E1B4B] p-4 sm:border-b-0">
              <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#4C477A]"><span>Lessons completed</span><BookOpenText size={19} className="shrink-0 text-[#834DFB]" /></div>
              <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-[#1E1B4B]">{overview.completed_lessons}<span className="ml-1 text-sm font-medium text-[#6B668D]">/ {overview.total_lessons}</span></p>
            </article>
            <article className="border-b-2 border-[#1E1B4B] p-4 sm:border-b-0 sm:border-r-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#4C477A]"><span>Overall progress</span><Target size={19} className="shrink-0 text-[#834DFB]" /></div>
              <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-[#1E1B4B]">{overview.completion_percent}%</p>
            </article>
            <article className="border-r-2 border-[#1E1B4B] p-4">
              <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#4C477A]"><span>Learning streak</span><Flame size={19} className="shrink-0 text-[#834DFB]" /></div>
              <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-[#1E1B4B]">{overview.streak_days}<span className="ml-1 text-sm font-medium text-[#6B668D]">days</span></p>
            </article>
            <article className="p-4">
              <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#4C477A]"><span>Total XP</span><Lightning size={19} className="shrink-0 text-[#834DFB]" /></div>
              <p className="mt-3 font-mono text-2xl font-bold tabular-nums text-[#1E1B4B]">{overview.total_xp.toLocaleString()}</p>
            </article>
          </div>

          <section className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5" aria-label="Daily learning goal">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Daily learning goal</p>
                <p className="mt-1 font-display text-xl font-semibold text-[#1E1B4B]">{overview.today_xp} / {overview.daily_goal_xp} XP</p>
              </div>
              <p className="font-mono text-lg font-bold tabular-nums text-[#1E1B4B]">{overview.daily_goal_percent}%</p>
            </div>
            <div className="mt-3 h-3 overflow-hidden border border-[#1E1B4B] bg-white" role="progressbar" aria-label="Daily XP goal progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={overview.daily_goal_percent}>
              <div className="h-full bg-[#834DFB] transition-[width]" style={{ width: overview.daily_goal_percent + '%' }} />
            </div>
          </section>
        </>
      )}
    </section>
  )
}
