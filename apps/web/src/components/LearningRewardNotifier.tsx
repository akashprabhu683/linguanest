import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Achievement = { code: string; title: string; unlocked: boolean }
type Challenge = { code: string; title: string; completed: boolean }
type Summary = {
  language_code: string
  total_xp: number
  level: number
  streak_days: number
  daily_goal_percent: number
  achievements: Achievement[]
}
type Snapshot = { summary: Summary; challenges: Challenge[] }

export function LearningRewardNotifier({ languageCode }: { languageCode: string }) {
  const { showReward, showAchievement } = useToast()
  const snapshotRef = useRef<Snapshot | null>(null)

  useEffect(() => {
    snapshotRef.current = null
    const client = supabase
    if (!client || !languageCode) return

    let active = true

    const readSnapshot = async (): Promise<Snapshot | null> => {
      try {
        // Challenge refresh can award its one-time XP, so read the summary after it.
        const challengeResult = await client.rpc('get_daily_challenges', { p_language_code: languageCode })
        const summaryResult = await client.rpc('get_gamification_summary', { p_language_code: languageCode })
        if (summaryResult.error || !summaryResult.data) return null
        const challengeData = challengeResult.error
          ? { challenges: [] }
          : challengeResult.data as { challenges?: Challenge[] }
        return {
          summary: summaryResult.data as unknown as Summary,
          challenges: challengeData.challenges ?? [],
        }
      } catch {
        return null
      }
    }

    const initialize = readSnapshot().then(snapshot => {
      if (active && snapshot) snapshotRef.current = snapshot
    })

    const refresh = async () => {
      await initialize
      if (!active) return
      const previous = snapshotRef.current
      const next = await readSnapshot()
      if (!active || !next) return
      snapshotRef.current = next
      if (!previous || previous.summary.language_code !== next.summary.language_code) return

      const messages: string[] = []
      const xpEarned = Math.max(0, next.summary.total_xp - previous.summary.total_xp)
      if (xpEarned > 0) messages.push(`+${xpEarned} XP earned`)
      if (next.summary.level > previous.summary.level) {
        messages.push(`Level up: ${previous.summary.level} → ${next.summary.level}`)
      }
      if (
        next.summary.streak_days > previous.summary.streak_days &&
        [3, 7, 14, 30, 60, 100].includes(next.summary.streak_days)
      ) messages.push(`${next.summary.streak_days}-day learning streak`)
      if (previous.summary.daily_goal_percent < 100 && next.summary.daily_goal_percent >= 100) {
        messages.push('Daily XP goal completed')
      }

      const unlocked = next.summary.achievements.filter(item =>
        item.unlocked && !previous.summary.achievements.some(old => old.code === item.code && old.unlocked),
      )
      if (unlocked.length) messages.push(`Achievement: ${unlocked.map(item => item.title).join(', ')}`)

      const completedChallenges = next.challenges.filter(item =>
        item.completed && !previous.challenges.some(old => old.code === item.code && old.completed),
      )
      if (completedChallenges.length) {
        messages.push(`Challenge completed: ${completedChallenges.map(item => item.title).join(', ')}`)
      }

      if (messages.length) {
        if (unlocked.length) {
          showAchievement(messages.join(' · '), unlocked.length === 1 ? unlocked[0].title : 'Achievements unlocked')
        } else {
          showReward(messages.join(' · '), next.summary.level > previous.summary.level ? 'Level up' : 'Learning rewards')
        }
      }
    }

    // Keep this listener mounted for the whole learner workspace, not only the Rewards page.
    let queue = Promise.resolve()
    const onActivity = () => {
      queue = queue.then(refresh).catch(() => undefined)
    }
    window.addEventListener('linguanest:activity-updated', onActivity)
    return () => {
      active = false
      window.removeEventListener('linguanest:activity-updated', onActivity)
    }
  }, [languageCode, showReward, showAchievement])

  return null
}
