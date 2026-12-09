import { useMemo, useState } from 'react'
import { LessonContentRenderer, type TeachingSection } from './LessonContentRenderer'
import { assessLessonReadiness } from '../lib/lessonPublishingReadiness'
import { validateLessonContentStructure } from '../lib/lessonContentValidation'

type PreviewExercise = {
  exercise_type: 'multiple_choice' | 'fill_blank' | 'listening' | 'matching' | 'sentence_order'
  prompt: string
  options: string[]
  hasAnswerKey: boolean
  expectedAnswer?: string
}
type Props = {
  title: string
  summary: string
  languageCode: string
  level: string
  sections: TeachingSection[]
  exercises: PreviewExercise[]
}
const exerciseLabels: Record<PreviewExercise['exercise_type'], string> = {
  multiple_choice: 'Multiple choice', fill_blank: 'Fill in the blank', listening: 'Listening',
  matching: 'Matching pairs', sentence_order: 'Sentence arrangement',
}
function ExercisePreview({ exercise, index }: { exercise: PreviewExercise; index: number }) {
  const [selected, setSelected] = useState('')
  const [typed, setTyped] = useState('')
  const [ordered, setOrdered] = useState<string[]>([])
  const pairs = exercise.options.map((option) => {
    const separator = option.indexOf('::')
    return separator < 0 ? null : { left: option.slice(0, separator).trim(), right: option.slice(separator + 2).trim() }
  }).filter((pair): pair is { left: string; right: string } => Boolean(pair?.left && pair.right))
  const remaining = exercise.options.filter((option) => !ordered.includes(option))
  return (
    <article className="border border-[#D4CCF7] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#834DFB]">Exercise {index + 1}</p>
        <span className="border border-[#D4CCF7] px-2 py-1 text-[10px] font-bold text-[#4C477A]">{exerciseLabels[exercise.exercise_type]}</span>
      </div>
      <h4 dir="auto" className="mt-3 text-sm font-bold leading-6 text-[#1E1B4B]">{exercise.prompt || 'Question prompt is missing'}</h4>
      {exercise.exercise_type === 'fill_blank' && <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Type your response…" className="mt-3 w-full border-2 border-[#D4CCF7] bg-white p-3 text-sm text-[#1E1B4B]" />}
      {(exercise.exercise_type === 'multiple_choice' || exercise.exercise_type === 'listening') && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{exercise.options.filter(Boolean).map((option, optionIndex) => <button key={optionIndex} type="button" onClick={() => setSelected(option)} aria-pressed={selected === option} className={selected === option ? 'border border-[#834DFB] bg-[#F5F3FF] px-3 py-2 text-left text-sm text-[#1E1B4B]' : 'border border-[#D4CCF7] bg-white px-3 py-2 text-left text-sm text-[#4C477A]'}>{option}</button>)}</div>
      )}
      {exercise.exercise_type === 'matching' && <div className="mt-3 space-y-2">{pairs.length ? pairs.map((pair, pairIndex) => <div key={pairIndex} className="grid grid-cols-2 gap-2"><span className="border border-[#D4CCF7] bg-[#F5F3FF] p-2 text-sm text-[#1E1B4B]">{pair.left}</span><span className="border border-[#D4CCF7] p-2 text-sm text-[#4C477A]">{pair.right}</span></div>) : <p className="text-xs text-[#805A12]">Add matching pairs using the format: item :: meaning.</p>}</div>}
      {exercise.exercise_type === 'sentence_order' && <div className="mt-3 space-y-3"><div className="flex min-h-12 flex-wrap gap-2 border border-dashed border-[#D4CCF7] p-2">{ordered.length ? ordered.map((token, tokenIndex) => <button key={tokenIndex} type="button" onClick={() => setOrdered((current) => current.filter((_, i) => i !== tokenIndex))} className="border border-[#834DFB] bg-[#F5F3FF] px-2 py-1 text-sm text-[#1E1B4B]">{token}</button>) : <span className="self-center text-xs text-[#8A86A8]">Select tokens to build the sentence.</span>}</div><div className="flex flex-wrap gap-2">{remaining.filter(Boolean).map((token, tokenIndex) => <button key={tokenIndex} type="button" onClick={() => setOrdered((current) => [...current, token])} className="border border-[#1E1B4B] bg-white px-2.5 py-1.5 text-sm text-[#1E1B4B]">{token}</button>)}</div></div>}
      <p className="mt-3 text-[11px] text-[#6B668D]">Preview only — responses are not submitted or graded.</p>
    </article>
  )
}
export function LessonPreview({ title, summary, languageCode, level, sections, exercises }: Props) {
  const readiness = useMemo(() => assessLessonReadiness({
    title,
    summary,
    teachingHeadings: sections.map((section) => section.heading ?? ''),
    exercises: exercises.map((exercise) => ({ prompt: exercise.prompt, expectedAnswerConfigured: exercise.hasAnswerKey })),
  }), [title, summary, sections, exercises])
  const validation = useMemo(() => validateLessonContentStructure({
    sections,
    exercises: exercises.map((exercise) => ({
      exercise_type: exercise.exercise_type,
      prompt: exercise.prompt,
      options: exercise.options,
      expected_answer: exercise.expectedAnswer ?? '',
    })),
  }), [sections, exercises])
  const checks = readiness.checks
  const ready = readiness.ready && validation.valid
  return (
    <section aria-label="Learner lesson preview" className="space-y-6 border-2 border-[#834DFB] bg-[#F5F3FF] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D4CCF7] pb-4"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Learner preview</p><h3 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">{title || 'Untitled lesson'}</h3><p className="mt-1 text-xs text-[#4C477A]">{languageCode.toUpperCase()} · {level}</p>{summary && <p className="mt-3 max-w-3xl text-sm leading-6 text-[#4C477A]">{summary}</p>}</div><span className={ready ? 'border border-[#166534] bg-[#DCFCE7] px-3 py-1.5 text-xs font-extrabold text-[#166534]' : 'border border-[#92400E] bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E]'}>{ready ? 'Structurally ready' : 'Needs attention'}</span></div>
      <div className="border border-[#D4CCF7] bg-white p-4">
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Publishing readiness checklist</h4>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">{checks.map((check) => <li key={check.label} className="flex items-center gap-2 text-xs text-[#4C477A]"><span aria-hidden="true" className={check.passed ? 'font-black text-[#166534]' : 'font-black text-[#B45309]'}>{check.passed ? '✓' : '!'}</span>{check.label}</li>)}</ul>
        <p className="mt-3 text-[11px] leading-5 text-[#6B668D]">This checklist checks required fields and structural shape only. It does not assess linguistic accuracy, teaching quality, exercise correctness or publication permissions. It does not publish the lesson.</p>
      </div>
      <div className="border border-[#D4CCF7] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Content structure validation</h4><span className="font-mono text-[10px] font-bold text-[#4C477A]">{validation.checkedSections} blocks · {validation.checkedExercises} exercises</span></div>
        {validation.valid
          ? <p className="mt-3 text-xs font-bold text-[#166534]">No structural issues detected.</p>
          : <ul className="mt-3 space-y-2">{validation.issues.map((issue, index) => <li key={`${issue.id}-${index}`} className="border-l-2 border-[#D97706] pl-3 text-xs leading-5 text-[#4C477A]"><span className="font-bold text-[#1E1B4B]">{issue.location}:</span> {issue.message}</li>)}</ul>}
        <p className="mt-3 text-[11px] leading-5 text-[#6B668D]">Checks supported block types, table and step structure, example fields, exercise prompts, choices, and structured answer formats. It cannot verify whether the language content or answer is actually correct.</p>
      </div>
      <div><h4 className="mb-3 font-display text-lg font-semibold text-[#1E1B4B]">Teaching content</h4>{sections.length ? <LessonContentRenderer sections={sections} /> : <p className="border border-dashed border-[#D4CCF7] bg-white p-4 text-sm text-[#805A12]">No teaching sections have been added.</p>}</div>
      <div><h4 className="mb-3 font-display text-lg font-semibold text-[#1E1B4B]">Practice activities</h4>{exercises.length ? <div className="space-y-3">{exercises.map((exercise, index) => <ExercisePreview key={index} exercise={exercise} index={index} />)}</div> : <p className="border border-dashed border-[#D4CCF7] bg-white p-4 text-sm text-[#805A12]">No exercises have been added.</p>}</div>
    </section>
  )
}
