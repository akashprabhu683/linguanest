import { ClockIcon, ListChecksIcon } from '@phosphor-icons/react'
import type { LessonIntroData } from '../lib/lessonExperience'

type LessonIntroCardProps = {
  intro: LessonIntroData
  eyebrow: string
}

export function LessonIntroCard({ intro, eyebrow }: LessonIntroCardProps) {
  return (
    <div className="mt-6 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">
            {eyebrow} · {intro.languageCode.toUpperCase()}
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B] sm:text-3xl">
            {intro.title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4C477A]">{intro.summary}</p>
        </div>
        {intro.estimatedMinutes !== null && (
          <span className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-3 py-2 font-mono text-xs font-bold text-[#1E1B4B]">
            <ClockIcon size={15} /> {intro.estimatedMinutes} min
          </span>
        )}
      </div>

      <div className="mt-5 grid gap-4 border-t border-[#D4CCF7] pt-4 sm:grid-cols-2">
        {intro.objectives.length > 0 && (
          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">
              <ListChecksIcon size={15} className="text-[#834DFB]" /> Learning objectives
            </p>
            <ul className="mt-2 space-y-1 text-sm text-[#4C477A]">
              {intro.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 bg-[#834DFB]" aria-hidden="true" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="space-y-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Expected outcome</p>
            <p className="mt-1 text-sm text-[#4C477A]">{intro.expectedOutcome}</p>
          </div>
          {intro.prerequisiteTitle && (
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Builds on</p>
              <p className="mt-1 text-sm font-semibold text-[#6D28D9]">{intro.prerequisiteTitle}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
