import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type QuizSession = {
  id: string
  total_questions: number
  correct_questions: number
  solved_questions: number
  attempt_count: number
  score_percent: number
  status: 'in_progress' | 'completed' | 'abandoned'
  started_at: string
  completed_at: string | null
  lesson: { title: string } | null
}

export function QuizSessionHistory({ languageCode }: { languageCode: string }) {
  const [sessions, setSessions] = useState<QuizSession[]>([])
  const [loading, setLoading] = useState(true)

  const loadSessions = useCallback(async () => {
    if (!supabase) {
      setSessions([])
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('quiz_sessions')
      .select('id,total_questions,correct_questions,solved_questions,attempt_count,score_percent,status,started_at,completed_at,lesson:lessons(title)')
      .eq('language_code', languageCode)
      .order('started_at', { ascending: false })
      .limit(8)

    if (error) {
      console.error('Quiz session history could not be loaded:', error)
      setSessions([])
    } else {
      setSessions((data ?? []) as unknown as QuizSession[])
    }
    setLoading(false)
  }, [languageCode])

  useEffect(() => {
    setLoading(true)
    void loadSessions()
    const refresh = () => { void loadSessions() }
    window.addEventListener('linguanest:quiz-session-updated', refresh)
    return () => window.removeEventListener('linguanest:quiz-session-updated', refresh)
  }, [loadSessions])

  return (
    <section className="mt-8 border-2 border-[#1E1B4B] bg-white p-5 sm:p-6" aria-labelledby="quiz-history-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Your recent results</p>
          <h2 id="quiz-history-heading" className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">Quiz history</h2>
        </div>
        <p className="text-xs font-medium text-[#4C477A]">Latest 8 sessions in {languageCode.toUpperCase()}</p>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-[#4C477A]">Loading quiz results…</p>
      ) : sessions.length === 0 ? (
        <p className="mt-4 border border-dashed border-[#D4CCF7] bg-[#F5F3FF] p-4 text-sm text-[#4C477A]">Your completed and in-progress quiz sessions will appear here.</p>
      ) : (
        <div className="mt-4 divide-y divide-[#D4CCF7]">
          {sessions.map((session) => (
            <article key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-extrabold text-[#1E1B4B]">{session.lesson?.title ?? 'Learning lesson'}</h3>
                <p className="mt-1 text-xs text-[#4C477A]">
                  {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(session.started_at))}
                  {' · '}{session.attempt_count} {session.attempt_count === 1 ? 'attempt' : 'attempts'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-mono text-sm font-bold tabular-nums text-[#1E1B4B]">{session.score_percent}% first-try</p>
                  <p className="mt-1 text-[10px] font-semibold text-[#4C477A]">Solved {session.solved_questions}/{session.total_questions} · First try {session.correct_questions}/{session.total_questions}</p>
                </div>
                <span className={
                  'border px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider ' +
                  (session.status === 'completed'
                    ? 'border-[#834DFB] bg-[#F5F3FF] text-[#6D28D9]'
                    : session.status === 'abandoned'
                      ? 'border-[#D4CCF7] bg-white text-[#4C477A]'
                      : 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]')
                }>
                  {session.status === 'completed' ? 'Completed' : session.status === 'abandoned' ? 'Paused' : 'In progress'}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
