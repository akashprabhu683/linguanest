import { useCallback, useEffect, useRef, useState } from 'react'
import { Flame, GraduationCap, Lightning, Target, Trophy } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Achievement = { code: string; title: string; description: string; unlocked: boolean; threshold: number }
type DailyChallenge = { code: string; title: string; description: string; progress: number; target: number; reward_xp: number; completed: boolean }
type Summary = {
  language_code: string
  total_xp: number
  today_xp: number
  daily_goal_xp: number
  daily_goal_percent: number
  streak_days: number
  level: number
  level_progress_xp: number
  next_level_at_xp: number
  achievements: Achievement[]
  timezone: string
}

export function GamificationHub({ languageCode }: { languageCode: string }) {
  const { showError } = useToast()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [challenges, setChallenges] = useState<DailyChallenge[]>([])
  const [challengeDate, setChallengeDate] = useState('')
  const [loading, setLoading] = useState(Boolean(languageCode))
  const [savingGoal, setSavingGoal] = useState(false)
  const loadRequestId = useRef(0)
  const goalRequestId = useRef(0)

  const loadSummary = useCallback(async () => {
    const requestId = ++loadRequestId.current
    if (!supabase || !languageCode) {
      setSummary(null)
      setLoading(false)
      return
    }
    try {
      const [summaryResult, challengeResult] = await Promise.all([
        supabase.rpc('get_gamification_summary', { p_language_code: languageCode }),
        supabase.rpc('get_daily_challenges', { p_language_code: languageCode }),
      ])
      if (requestId !== loadRequestId.current) return
      if (summaryResult.error) {
        showError('We couldn’t load your rewards. Refresh the page and try again.', 'gamification-hub', 'Gamification')
        setSummary(null)
      } else {
        setSummary(summaryResult.data as unknown as Summary)
      }
      if (challengeResult.error) {
        showError('We couldn’t load today’s challenges. Refresh the page and try again.', 'daily-challenges', 'Daily challenges')
        setChallenges([])
      } else {
        const payload = challengeResult.data as { challenges?: DailyChallenge[]; challenge_date?: string }
        setChallenges(payload?.challenges ?? [])
        setChallengeDate(payload?.challenge_date ?? '')
      }
    } catch {
      if (requestId === loadRequestId.current) {
        setSummary(null)
        setChallenges([])
        setChallengeDate('')
        showError('We couldn’t load your learning rewards. Refresh the page and try again.', 'gamification-hub', 'Gamification')
      }
    } finally {
      if (requestId === loadRequestId.current) setLoading(false)
    }
  }, [languageCode, showError])

  useEffect(() => {
    let cancelled = false
    goalRequestId.current += 1
    setSavingGoal(false)
    const refresh = async () => {
      if (cancelled) return
      setLoading(true)
      await loadSummary()
    }
    void refresh()
    const onActivity = () => { void refresh() }
    window.addEventListener('linguanest:activity-updated', onActivity)
    return () => {
      cancelled = true
      loadRequestId.current += 1
      goalRequestId.current += 1
      window.removeEventListener('linguanest:activity-updated', onActivity)
    }
  }, [loadSummary])

  async function changeGoal(goal: number) {
    if (!supabase || !languageCode || savingGoal) return
    const requestId = ++goalRequestId.current
    setSavingGoal(true)
    try {
      const { error } = await supabase.rpc('update_daily_learning_goal', {
        p_language_code: languageCode,
        p_goal_xp: goal,
      })
      if (requestId !== goalRequestId.current) return
      if (error) {
        showError('We couldn’t save your daily XP goal. Please try again.', 'daily-xp-goal', 'Daily XP goal')
      } else {
        await loadSummary()
      }
    } catch {
      if (requestId === goalRequestId.current) {
        showError('We couldn’t save your daily XP goal. Please try again.', 'daily-xp-goal', 'Daily XP goal')
      }
    } finally {
      if (requestId === goalRequestId.current) setSavingGoal(false)
    }
  }

  if (!languageCode) return null

  const progress = summary?.next_level_at_xp
    ? Math.min(100, (summary.level_progress_xp / 100) * 100)
    : 0

  return (
    <section id="gamification-hub" tabIndex={-1} className="mt-8 space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#398078]">Learning rewards</p>
        <h2 className="mt-1 text-2xl font-bold">Your learning achievements</h2>
        <p className="mt-1 text-sm text-[#7a8983]">Earn points through lessons, correct answers and vocabulary practice.</p>
      </div>
      {loading ? (
        <div className="rounded-3xl border border-[#e5ebe4] bg-white p-6 text-sm text-[#71817b]">Loading your rewards…</div>
      ) : !summary ? (
        <div className="rounded-3xl border border-[#e5ebe4] bg-white p-6 text-sm text-[#71817b]">Your rewards are temporarily unavailable.</div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between text-sm font-semibold text-[#667873]">Total XP <Lightning size={20} className="text-[#398078]" /></div>
              <p className="mt-3 text-3xl font-bold">{summary.total_xp}</p>
              <p className="mt-1 text-xs text-[#8a9993]">For {languageCode.toUpperCase()}</p>
            </article>
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between text-sm font-semibold text-[#667873]">Current level <GraduationCap size={20} className="text-[#398078]" /></div>
              <p className="mt-3 text-3xl font-bold">{summary.level}</p>
              <p className="mt-1 text-xs text-[#8a9993]">{summary.level_progress_xp} / 100 XP to next level</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf1ec]"><div className="h-full rounded-full bg-[#398078]" style={{ width: progress + '%' }} /></div>
            </article>
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between text-sm font-semibold text-[#667873]">Learning streak <Flame size={20} className="text-[#b66b36]" /></div>
              <p className="mt-3 text-3xl font-bold">{summary.streak_days} <span className="text-base font-medium text-[#8a9993]">days</span></p>
              <p className="mt-1 text-xs text-[#8a9993]">Consecutive days with eligible activity</p>
            </article>
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
              <div className="flex items-center justify-between text-sm font-semibold text-[#667873]">Today’s XP <Target size={20} className="text-[#398078]" /></div>
              <p className="mt-3 text-3xl font-bold">{summary.today_xp} <span className="text-base font-medium text-[#8a9993]">/ {summary.daily_goal_xp}</span></p>
              <p className="mt-1 text-xs text-[#8a9993]">{summary.daily_goal_percent}% of your daily target</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf1ec]"><div className="h-full rounded-full bg-[#398078]" style={{ width: summary.daily_goal_percent + '%' }} /></div>
            </article>
          </div>
          <section id="daily-challenges" className="rounded-3xl border border-[#e5ebe4] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#398078]">Daily challenges</p>
                <h3 className="mt-1 text-xl font-bold">Small tasks. Extra rewards.</h3>
                <p className="mt-1 text-sm text-[#8a9993]">Complete today’s tasks to earn bonus XP. Progress resets at midnight IST.</p>
              </div>
              {challengeDate && <span className="rounded-full bg-[#f2f6f1] px-3 py-1.5 text-xs font-semibold text-[#526a65]">{challengeDate} · IST</span>}
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {challenges.map((challenge) => {
                const percent = Math.min(100, Math.round((challenge.progress / challenge.target) * 100))
                return <article key={challenge.code} className={'rounded-2xl border p-4 ' + (challenge.completed ? 'border-[#cfe2d6] bg-[#f4faf5]' : 'border-[#e7ebe5] bg-[#fcfdfa]')}>
                  <div className="flex items-start justify-between gap-2">
                    <div><h4 className="text-sm font-bold">{challenge.title}</h4><p className="mt-1 min-h-10 text-xs leading-5 text-[#71817b]">{challenge.description}</p></div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#398078]">+{challenge.reward_xp} XP</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#667873]">
                    <span>{challenge.progress} / {challenge.target}</span>
                    <span>{challenge.completed ? 'Completed' : percent + '%'}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf1ec]"><div className="h-full rounded-full bg-[#398078] transition-all" style={{ width: percent + '%' }} /></div>
                </article>
              })}
            </div>
          </section>
          <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
            <section id="daily-xp-goal" className="rounded-3xl border border-[#e5ebe4] bg-white p-6">
              <div className="flex items-center gap-3"><Target size={22} className="text-[#398078]" /><div><h3 className="font-bold">Daily XP goal</h3><p className="text-xs text-[#8a9993]">Choose a target for this language</p></div></div>
              <label htmlFor="daily-xp-goal-select" className="mt-5 block text-sm font-semibold text-[#526a65]">Daily target</label>
              <select id="daily-xp-goal-select" value={summary.daily_goal_xp} disabled={savingGoal} onChange={(event) => void changeGoal(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-[#d7dfd9] bg-white px-4 py-3 text-sm font-semibold text-[#20383a] outline-none focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15 disabled:opacity-50">
                {Array.from({ length: 20 }, (_, index) => (index + 1) * 10).map((goal) => <option key={goal} value={goal}>{goal} XP per day</option>)}
              </select>
              <p className="mt-4 text-xs leading-5 text-[#8a9993]">Your goal is saved separately for each learning language. The default is 30 XP per day.</p>
            </section>
            <section className="rounded-3xl border border-[#e5ebe4] bg-white p-6">
              <div className="flex items-center gap-3"><Trophy size={22} className="text-[#398078]" /><div><h3 className="font-bold">Achievements</h3><p className="text-xs text-[#8a9993]">{summary.achievements.filter((item) => item.unlocked).length} of {summary.achievements.length} unlocked</p></div></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {summary.achievements.map((achievement) => <article key={achievement.code} className={'rounded-2xl border p-4 ' + (achievement.unlocked ? 'border-[#cfe2d6] bg-[#f4faf5]' : 'border-[#e7ebe5] bg-[#fafbf9] opacity-75')}>
                  <div className="flex items-center justify-between gap-2"><h4 className="text-sm font-bold">{achievement.title}</h4><span className="text-xs font-semibold text-[#398078]">{achievement.unlocked ? 'Unlocked' : 'Locked'}</span></div>
                  <p className="mt-1 text-xs leading-5 text-[#71817b]">{achievement.description}</p>
                </article>)}
              </div>
            </section>
          </div>
        </>
      )}
    </section>
  )
}
