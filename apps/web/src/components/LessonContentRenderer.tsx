import { SpeakerHigh } from '@phosphor-icons/react'

export type TeachingExample = string | { target: string; translation: string }
export type TeachingSection = {
  type?: 'text' | 'rule' | 'vocabulary' | 'table' | 'steps' | 'callout' | 'mistake'
  heading: string
  body?: string
  examples?: TeachingExample[]
  columns?: string[]
  rows?: string[][]
  items?: (string | { title: string; description?: string })[]
  note?: string
  tone?: 'info' | 'warning' | 'success'
}

type Props = {
  sections?: TeachingSection[]
  onSpeak?: (text: string) => void
}

const panelTone: Record<NonNullable<TeachingSection['tone']>, string> = {
  info: 'border-[#D4CCF7] bg-white',
  warning: 'border-[#E8B44B] bg-[#FFF9E8]',
  success: 'border-[#8CC9A5] bg-[#F0FAF3]',
}

function ExampleList({ examples, onSpeak }: { examples: TeachingExample[]; onSpeak?: (text: string) => void }) {
  return (
    <div className="mt-4 space-y-2">
      {examples.map((example, index) => {
        const target = typeof example === 'string' ? example : example.target
        const translation = typeof example === 'string' ? '' : example.translation
        return (
          <div key={`${target}-${index}`} className="flex flex-wrap items-center justify-between gap-3 border border-[#D4CCF7] bg-white px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span dir="auto" className="text-base font-bold text-[#1E1B4B]">{target}</span>
              {onSpeak && <button type="button" onClick={() => onSpeak(target)} aria-label={`Hear ${target}`} className="shrink-0 p-2 text-[#834DFB] hover:bg-[#F5F3FF]"><SpeakerHigh size={18} weight="bold" aria-hidden="true" /></button>}
            </div>
            {translation && <span dir="auto" className="text-sm font-medium text-[#4C477A]">{translation}</span>}
          </div>
        )
      })}
    </div>
  )
}

function SectionItems({ items }: { items: NonNullable<TeachingSection['items']> }) {
  return (
    <ol className="mt-4 space-y-3">
      {items.map((item, index) => {
        const title = typeof item === 'string' ? item : item.title
        const description = typeof item === 'string' ? '' : item.description
        return <li key={`${title}-${index}`} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center border border-[#834DFB] bg-white font-mono text-xs font-bold text-[#6D28D9]">{index + 1}</span><div><p className="text-sm font-bold text-[#1E1B4B]">{title}</p>{description && <p className="mt-1 text-sm leading-6 text-[#4C477A]">{description}</p>}</div></li>
      })}
    </ol>
  )
}

function SectionTable({ section }: { section: TeachingSection }) {
  if (!section.rows?.length) return null
  return (
    <div className="mt-4 overflow-x-auto border border-[#D4CCF7] bg-white">
      <table className="w-full min-w-[280px] border-collapse text-left text-sm">
        {section.columns?.length ? <thead><tr>{section.columns.map((column, index) => <th key={index} className="border-b border-[#D4CCF7] bg-[#F5F3FF] px-3 py-2 font-bold text-[#1E1B4B]">{column}</th>)}</tr></thead> : null}
        <tbody>{section.rows.map((row, rowIndex) => <tr key={rowIndex} className="border-b border-[#E8E3FA] last:border-0">{row.map((cell, cellIndex) => <td key={cellIndex} dir="auto" className="px-3 py-2.5 text-[#4C477A]">{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export function LessonContentRenderer({ sections = [], onSpeak }: Props) {
  return (
    <div className="space-y-5">
      {sections.map((section, index) => {
        const type = section.type ?? 'text'
        const isCallout = type === 'callout' || type === 'mistake'
        const tone = section.tone ?? (type === 'mistake' ? 'warning' : 'info')
        return (
          <article key={`${section.heading}-${index}`} className={isCallout ? `border px-5 py-4 ${panelTone[tone]}` : 'border border-[#D4CCF7] bg-[#F5F3FF] p-5 sm:p-6'}>
            <div className="flex flex-wrap items-center gap-2">
              {type === 'mistake' && <span className="border border-[#E8B44B] bg-white px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#805A12]">Common mistake</span>}
              {type === 'rule' && <span className="border border-[#834DFB] bg-white px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6D28D9]">Key rule</span>}
              {type === 'vocabulary' && <span className="border border-[#D4CCF7] bg-white px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6D28D9]">Vocabulary</span>}
              <h3 className="font-bold text-[#1E1B4B]">{section.heading}</h3>
            </div>
            {section.body && <p dir="auto" className="mt-2 text-sm leading-7 text-[#4C477A]">{section.body}</p>}
            {section.note && <p dir="auto" className="mt-3 border-l-2 border-[#834DFB] pl-3 text-sm font-semibold leading-6 text-[#1E1B4B]">{section.note}</p>}
            {type === 'table' && <SectionTable section={section} />}
            {type === 'steps' && section.items?.length ? <SectionItems items={section.items} /> : null}
            {section.examples?.length ? <ExampleList examples={section.examples} onSpeak={onSpeak} /> : null}
            {type === 'mistake' && <p className="mt-3 text-xs font-bold text-[#805A12]">Remember: check this distinction before continuing.</p>}
          </article>
        )
      })}
    </div>
  )
}
