import { useCallback, useEffect, useRef, useState } from 'react'
import { CustomSelect } from './CustomSelect'
import { FlameIcon as Flame, GraduationCapIcon as GraduationCap, LightningIcon as Lightning, TargetIcon as Target, TrophyIcon as Trophy } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Achievement = { code: string; title: string; description: string; unlocked: boolean; threshold: number }
type DailyChallenge = { code: string; title: string; description: string; progress: number; target: number; reward_xp: number; completed: boolean }
type LeaderboardEntry = { rank: number; label: string; xp: number; is_you: boolean }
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
  const { showError, showReward, showAchievement } = useToast()
  const [summary, setSummary] = useState<Summary | null>(null)
  const [challenges, setChallenges] = useState<DailyChallenge[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [leaderboardWeek, setLeaderboardWeek] = useState('')
  const [challengeDate, setChallengeDate] = useState('')
  const [loading, setLoading] = useState(Boolean(languageCode))
  const [savingGoal, setSavingGoal] = useState(false)
  const loadRequestId = useRef(0)
  const goalRequestId = useRef(0)
  const previousSnapshotRef = useRef<{ summary: Summary; challenges: DailyChallenge[] } | null>(null)
  const [rewardSoundsEnabled, setRewardSoundsEnabled] = useState(() => {
    try {
      const saved = window.localStorage.getItem('linguanest:sound-effects-v1')
      return saved === null ? true : saved === 'true'
    } catch { return true }
  })

  useEffect(() => {
    const syncSound = (event: Event) => {
      const custom = event as CustomEvent<boolean>
      if (typeof custom.detail === 'boolean') setRewardSoundsEnabled(custom.detail)
      else {
        try { setRewardSoundsEnabled(window.localStorage.getItem('linguanest:sound-effects-v1') !== 'false') } catch { setRewardSoundsEnabled(true) }
      }
    }
    window.addEventListener('linguanest:sound-setting', syncSound)
    window.addEventListener('storage', syncSound)
    return () => {
      window.removeEventListener('linguanest:sound-setting', syncSound)
      window.removeEventListener('storage', syncSound)
    }
  }, [])

  useEffect(() => {
    try { window.localStorage.setItem('linguanest:sound-effects-v1', String(rewardSoundsEnabled)) } catch {
      // Sound preference remains available for this session if storage is unavailable.
    }
    window.dispatchEvent(new CustomEvent('linguanest:sound-setting', { detail: rewardSoundsEnabled }))
  }, [rewardSoundsEnabled])

  const loadSummary = useCallback(async (notify = false) => {
    const requestId = ++loadRequestId.current
    if (!supabase || !languageCode) {
      setSummary(null)
      setLoading(false)
      return
    }
    try {
      const [challengeResult, summaryResult, leaderboardResult] = await Promise.all([
        supabase.rpc('get_daily_challenges', { p_language_code: languageCode }),
        supabase.rpc('get_gamification_summary', { p_language_code: languageCode }),
        supabase.rpc('get_gamification_leaderboard', { p_language_code: languageCode, p_limit: 10 }),
      ])
      if (requestId !== loadRequestId.current) return
      if (summaryResult.error) {
        showError('We couldn’t load your rewards. Refresh the page and try again.', 'gamification-hub', 'Gamification')
        setSummary(null)
      } else {
        const nextSummary = summaryResult.data as unknown as Summary
        const previous = previousSnapshotRef.current
        const payload = challengeResult.error
          ? { challenges: previous?.challenges ?? [], challenge_date: '' }
          : challengeResult.data as { challenges?: DailyChallenge[]; challenge_date?: string }
        const nextChallenges = payload?.challenges ?? []

        if (notify && previous && previous.summary.language_code === nextSummary.language_code) {
          const messages: string[] = []
          const xpEarned = Math.max(0, nextSummary.total_xp - previous.summary.total_xp)
          if (xpEarned > 0) messages.push(`+${xpEarned} XP earned`)
          if (nextSummary.level > previous.summary.level) messages.push(`Level up: ${previous.summary.level} → ${nextSummary.level}`)
          if (nextSummary.streak_days > previous.summary.streak_days && [3, 7, 14, 30, 60, 100].includes(nextSummary.streak_days)) {
            messages.push(`${nextSummary.streak_days}-day learning streak`)
          }
          if (previous.summary.daily_goal_percent < 100 && nextSummary.daily_goal_percent >= 100) {
            messages.push('Daily XP goal completed')
          }
          const unlocked = nextSummary.achievements.filter(item =>
            item.unlocked && !previous.summary.achievements.some(old => old.code === item.code && old.unlocked),
          )
          if (unlocked.length) messages.push(`Achievement: ${unlocked.map(item => item.title).join(', ')}`)
          const completedChallenges = nextChallenges.filter(item =>
            item.completed && !previous.challenges.some(old => old.code === item.code && old.completed),
          )
          if (completedChallenges.length) messages.push(`Challenge completed: ${completedChallenges.map(item => item.title).join(', ')}`)

          if (messages.length) {
            if (unlocked.length) showAchievement(messages.join(' · '), unlocked.length === 1 ? unlocked[0].title : 'Achievements unlocked')
            else showReward(messages.join(' · '), nextSummary.level > previous.summary.level ? 'Level up' : 'Learning rewards')
          }
        }

        previousSnapshotRef.current = { summary: nextSummary, challenges: nextChallenges }
        setSummary(nextSummary)
        if (leaderboardResult.error) {
          setLeaderboard([])
          setLeaderboardWeek('')
          showError('We couldn’t load this week’s leaderboard. Refresh the page and try again.', 'gamification-leaderboard', 'Leaderboard')
        } else {
          const leaderboardData = leaderboardResult.data as { entries?: LeaderboardEntry[]; week_start?: string }
          setLeaderboard(leaderboardData.entries ?? [])
          setLeaderboardWeek(leaderboardData.week_start ?? '')
        }
        if (challengeResult.error) {
          showError('We couldn’t load today’s challenges. Refresh the page and try again.', 'daily-challenges', 'Daily challenges')
          setChallenges([])
        } else {
          setChallenges(nextChallenges)
        }
        setChallengeDate(payload?.challenge_date ?? '')
      }
    } catch {
      if (requestId === loadRequestId.current) {
        setSummary(null)
        setChallenges([])
        setLeaderboard([])
        setLeaderboardWeek('')
        setChallengeDate('')
        showError('We couldn’t load your learning rewards. Refresh the page and try again.', 'gamification-hub', 'Gamification')
      }
    } finally {
      if (requestId === loadRequestId.current) setLoading(false)
    }
  }, [languageCode, showError, showReward, showAchievement])

  useEffect(() => {
    let cancelled = false
    goalRequestId.current += 1
    setSavingGoal(false)
    previousSnapshotRef.current = null
    const refresh = async (notify = false) => {
      if (cancelled) return
      setLoading(true)
      await loadSummary(notify)
    }
    void refresh()
    const onActivity = () => { void refresh(true) }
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
    <section id="gamification-hub" tabIndex={-1} className="mt-8 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Learning rewards</p>
        <h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Your learning achievements</h2>
        <p className="mt-1 text-sm text-[#4C477A]">Earn points through lessons, correct answers and vocabulary practice.</p>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 border border-[#D4CCF7] bg-white px-3 py-2 text-xs font-bold text-[#1E1B4B]">
          <input type="checkbox" checked={rewardSoundsEnabled} onChange={event => setRewardSoundsEnabled(event.target.checked)} className="size-4 accent-[#834DFB]" />
          Reward sounds
          <span className="font-normal text-[#4C477A]">{rewardSoundsEnabled ? 'On' : 'Off'}</span>
        </label>
      </div>
      {loading ? (
        <div className="border-2 border-[#1E1B4B] bg-white p-6 text-sm font-medium text-[#4C477A]">Loading your rewards…</div>
      ) : !summary ? (
        <div className="border-2 border-[#1E1B4B] bg-white p-6 text-sm font-medium text-[#4C477A]">Your rewards are temporarily unavailable.</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="border-2 border-[#1E1B4B] bg-[#F0E100] p-5 text-[#1E1B4B]">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider">Total XP <Lightning size={20} weight="fill" /></div>
              <p className="mt-3 font-mono text-3xl font-bold">{summary.total_xp}</p>
              <p className="mt-1 text-xs font-bold">For {languageCode.toUpperCase()}</p>
            </article>
            <article className="border-2 border-[#1E1B4B] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Current level <GraduationCap size={20} className="text-[#834DFB]" /></div>
              <p className="mt-3 font-mono text-3xl font-bold text-[#1E1B4B]">{summary.level}</p>
              <p className="mt-1 text-xs text-[#4C477A]">{summary.level_progress_xp} / 100 XP to next level</p>
              <div className="mt-3 h-2.5 overflow-hidden border border-[#D4CCF7] bg-[#F5F3FF]"><div className="h-full bg-[#834DFB]" style={{ width: progress + '%' }} /></div>
            </article>
            <article className="border-2 border-[#1E1B4B] bg-[#F0E100] p-5 text-[#1E1B4B]">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider">Learning streak <Flame size={20} weight="fill" /></div>
              <p className="mt-3 font-mono text-3xl font-bold">{summary.streak_days} <span className="font-sans text-base font-bold">days</span></p>
              <p className="mt-1 text-xs font-bold">Consecutive active days</p>
            </article>
            <article className="border-2 border-[#1E1B4B] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Today’s XP <Target size={20} className="text-[#834DFB]" /></div>
              <p className="mt-3 font-mono text-3xl font-bold text-[#1E1B4B]">{summary.today_xp} <span className="text-base font-medium text-[#666194]">/ {summary.daily_goal_xp}</span></p>
              <p className="mt-1 text-xs text-[#4C477A]">{summary.daily_goal_percent}% of your daily target</p>
              <div className="mt-3 h-2.5 overflow-hidden border border-[#D4CCF7] bg-[#F5F3FF]"><div className="h-full bg-[#834DFB]" style={{ width: summary.daily_goal_percent + '%' }} /></div>
            </article>
          </div>
          <section id="daily-challenges" className="border-2 border-[#1E1B4B] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D4CCF7] pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Daily challenges</p>
                <h3 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">Small tasks. Extra rewards.</h3>
                <p className="mt-1 text-sm text-[#4C477A]">Complete today’s tasks to earn bonus XP. Progress resets at midnight IST.</p>
              </div>
              {challengeDate && <span className="border border-[#1E1B4B] bg-[#F5F3FF] px-3 py-1.5 font-mono text-xs font-bold text-[#1E1B4B]">{challengeDate} · IST</span>}
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {challenges.map((challenge) => {
                const percent = Math.min(100, Math.round((challenge.progress / challenge.target) * 100))
                return <article key={challenge.code} className={'border-2 p-4 ' + (challenge.completed ? 'border-[#1E1B4B] bg-[#EDE9FE]' : 'border-[#D4CCF7] bg-[#F9F8FF]')}>
                  <div className="flex items-start justify-between gap-2">
                    <div><h4 className="text-sm font-extrabold text-[#1E1B4B]">{challenge.title}</h4><p className="mt-1 min-h-10 text-xs leading-5 text-[#4C477A]">{challenge.description}</p></div>
                    <span className="shrink-0 border border-[#1E1B4B] bg-[#F0E100] px-2.5 py-1 font-mono text-xs font-extrabold text-[#1E1B4B]">+{challenge.reward_xp} XP</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs font-bold text-[#1E1B4B]">
                    <span className="font-mono">{challenge.progress} / {challenge.target}</span>
                    <span>{challenge.completed ? 'Completed' : percent + '%'}</span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden border border-[#1E1B4B] bg-white"><div className="h-full bg-[#834DFB] transition-all" style={{ width: percent + '%' }} /></div>
                </article>
              })}
            </div>
          </section>
          <section id="weekly-leaderboard" className="border-2 border-[#1E1B4B] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D4CCF7] pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Weekly leaderboard</p>
                <h3 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">Learn together, progress together</h3>
                <p className="mt-1 text-sm text-[#4C477A]">Ranked by XP earned this week in {languageCode.toUpperCase()}. Rankings reset every Monday (IST).</p>
              </div>
              {leaderboardWeek && <span className="border border-[#1E1B4B] bg-[#F5F3FF] px-3 py-1.5 font-mono text-xs font-bold text-[#1E1B4B]">Week of {leaderboardWeek}</span>}
            </div>
            {leaderboard.length === 0 ? (
              <p className="mt-5 border border-dashed border-[#D4CCF7] bg-[#F9F8FF] p-5 text-sm text-[#4C477A]">No leaderboard activity is available yet.</p>
            ) : (
              <ol className="mt-4 divide-y divide-[#D4CCF7]">
                {leaderboard.map(entry => (
                  <li key={entry.rank + '-' + entry.label} className={'flex items-center gap-3 px-3 py-3 ' + (entry.is_you ? 'bg-[#F5F3FF]' : '')}>
                    <span className="grid size-8 shrink-0 place-items-center border border-[#1E1B4B] bg-[#F0E100] font-mono text-sm font-extrabold text-[#1E1B4B]">{entry.rank}</span>
                    <span className="min-w-0 flex-1 text-sm font-extrabold text-[#1E1B4B]">{entry.label}{entry.is_you ? ' (you)' : ''}</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#4C477A]">{entry.xp} XP</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-3 text-xs text-[#6B668D]">Learners are shown with anonymous labels. Only weekly XP totals are shared.</p>
          </section>
          <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <section id="daily-xp-goal" className="border-2 border-[#1E1B4B] bg-white p-6">
              <div className="flex items-center gap-3 border-b border-[#D4CCF7] pb-4"><Target size={22} className="text-[#834DFB]" /><div><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Daily XP goal</h3><p className="text-xs text-[#4C477A]">Choose a target for this language</p></div></div>
              <label htmlFor="daily-xp-goal-select" className="mt-5 block text-sm font-bold text-[#1E1B4B]">Daily target</label>
              <div className="mt-2">
                <CustomSelect id="daily-xp-goal-select" ariaLabel="Daily XP target" value={String(summary.daily_goal_xp)} disabled={savingGoal} onChange={(value) => void changeGoal(Number(value))} options={Array.from({ length: 20 }, (_, index) => (index + 1) * 10).map((goal) => ({ value: String(goal), label: String(goal) + ' XP per day' }))} />
              </div>
              <p className="mt-4 text-xs leading-5 text-[#4C477A]">Your goal is saved separately for each learning language. The default is 30 XP per day.</p>
            </section>
            <section className="border-2 border-[#1E1B4B] bg-white p-6">
              <div className="flex items-center gap-3 border-b border-[#D4CCF7] pb-4"><Trophy size={22} className="text-[#834DFB]" /><div><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Achievements</h3><p className="text-xs text-[#4C477A]">{summary.achievements.filter((item) => item.unlocked).length} of {summary.achievements.length} unlocked</p></div></div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {summary.achievements.map((achievement) => <article key={achievement.code} className={'border-2 p-4 ' + (achievement.unlocked ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-[#F9F8FF] text-[#4C477A] opacity-80')}>
                  <div className="flex items-center justify-between gap-2"><h4 className="text-sm font-extrabold">{achievement.title}</h4><span className={`px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${achievement.unlocked ? 'bg-[#1E1B4B] text-[#F0E100]' : 'border border-[#D4CCF7] bg-white text-[#4C477A]'}`}>{achievement.unlocked ? 'Unlocked' : 'Locked'}</span></div>
                  <p className="mt-1.5 text-xs leading-5">{achievement.description}</p>
                </article>)}
              </div>
            </section>
          </div>
        </>
      )}
    </section>
  )
}
