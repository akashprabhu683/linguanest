import { ArrowRightIcon, CheckCircleIcon } from '@phosphor-icons/react'
import type { CompletionSummary } from '../lib/lessonExperience'

type NextLessonInfo = {
  title: string
  summary: string
}

type LessonCompletionPanelProps = {
  summary: CompletionSummary
  nextLesson: NextLessonInfo | null
  nextLabel?: string
  onContinue: () => void
  onBack: () => void
  backLabel: string
  busy?: boolean
  completionMessage?: string
}

export function LessonCompletionPanel({
  summary,
  nextLesson,
  nextLabel = 'Continue learning',
  onContinue,
  onBack,
  backLabel,
  busy = false,
  completionMessage,
}: LessonCompletionPanelProps) {
  return (
    <section className="mt-8 border-2 border-[#1E1B4B] bg-[#F0E100] p-6 text-[#1E1B4B] shadow-[6px_6px_0_0_#1E1B4B] sm:p-8" aria-live="polite">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white">
          <CheckCircleIcon size={28} weight="fill" />
        </span>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.15em]">Lesson milestone complete</p>
          <h3 className="font-display mt-1 text-2xl font-semibold">Congratulations — lesson complete!</h3>
          <p className="mt-2 text-sm font-medium leading-6">
            You answered {summary.correctAnswers} out of {summary.totalExercises} questions correctly. Your progress and rewards have been saved.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-2 border-[#1E1B4B] bg-white p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Correct answers</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
            {summary.correctAnswers}/{summary.totalExercises}
          </p>
        </div>
        <div className="border-2 border-[#1E1B4B] bg-white p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Accuracy</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">{summary.accuracyPercent}%</p>
        </div>
        <div className="border-2 border-[#1E1B4B] bg-white p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Attempts</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">{summary.exercisesAttempted}</p>
        </div>
        {summary.elapsedSeconds !== null ? (
          <div className="border-2 border-[#1E1B4B] bg-white p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Time spent</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">
              {summary.elapsedSeconds >= 60 ? `${Math.floor(summary.elapsedSeconds / 60)}m ${summary.elapsedSeconds % 60}s` : `${summary.elapsedSeconds}s`}
            </p>
          </div>
        ) : (
          <div className="border-2 border-[#1E1B4B] bg-white p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Progress</p>
            <p className="mt-1 text-2xl font-extrabold text-[#834DFB]">Saved</p>
          </div>
        )}
      </div>

      {(summary.conceptsLearned.length > 0 || summary.areasToReview.length > 0) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {summary.conceptsLearned.length > 0 && (
            <div className="border-2 border-[#1E1B4B] bg-white p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#6D28D9]">Questions answered correctly</p>
              <ul className="mt-2 space-y-1 text-xs font-medium text-[#1E1B4B]">
                {summary.conceptsLearned.map((item, i) => <li key={i} className="truncate">• {item}</li>)}
              </ul>
            </div>
          )}
          {summary.areasToReview.length > 0 && (
            <div className="border-2 border-[#1E1B4B] bg-white p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#991B1B]">Questions to review</p>
              <ul className="mt-2 space-y-1 text-xs font-medium text-[#4C477A]">
                {summary.areasToReview.map((item, i) => <li key={i} className="truncate">• {item}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {nextLesson ? (
        <div className="mt-5 border-2 border-[#1E1B4B] bg-white p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Recommended next lesson</p>
          <p className="mt-1 text-base font-extrabold text-[#1E1B4B]">{nextLesson.title}</p>
          <p className="mt-1 text-xs text-[#4C477A]">{nextLesson.summary}</p>
        </div>
      ) : completionMessage ? (
        <p className="mt-5 border-2 border-[#1E1B4B] bg-white px-4 py-3 text-sm font-bold text-[#1E1B4B]">
          {completionMessage}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        {nextLesson && (
          <button type="button" onClick={onContinue} disabled={busy} className="ln-primary-action inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50">
            {nextLabel} <ArrowRightIcon size={16} />
          </button>
        )}
        <button type="button" onClick={onBack} className="border-2 border-[#1E1B4B] bg-white px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#ECE8FF]">
          {backLabel}
        </button>
      </div>
    </section>
  )
}
