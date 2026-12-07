import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle, LockKey, Play, SpeakerHigh, Target } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { speakText } from '../lib/speech'
import { useToast } from './ToastProvider'

type Stage = { stage_code: string; sort_order: number; title: string; description: string; proficiency_band: string; status: string }
type LanguageStage = { stage_code: string; display_title: string; description: string; status: string }
type Module = { id: string; stage_code: string; module_code: string; title: string; description: string; sort_order: number; status: string }
type CurriculumLesson = { id: string; language_code: string; category_code: string; slug: string; level: string; title: string; summary: string; estimated_minutes: number; sort_order: number; content: { sections?: { heading: string; body: string; examples?: (string | { target: string; translation: string })[] }[] } }
type MatchingOptionGroup = { kind: 'left' | 'right'; items: string[] }
type Exercise = { id: string; exercise_type: 'multiple_choice' | 'fill_blank' | 'listening' | 'matching' | 'sentence_order'; prompt: string; options: (string | MatchingOptionGroup)[]; hint: string | null; position: number }
type Progress = { lesson_id: string; status: string }
type Result = { is_correct: boolean; explanation: string; completed_exercises: number; total_exercises: number; lesson_completed: boolean; correct_answer?: unknown }

function formatCorrectAnswer(value: unknown): string {
  if (Array.isArray(value)) return value.map(item => formatCorrectAnswer(item)).join(' → ')
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${formatCorrectAnswer(item)}`)
      .join(' · ')
  }
  return value == null ? '' : String(value)
}

const stageNotes: Record<string, string> = {
  foundations: 'Start with letters, sounds, spelling and your first readable words.',
  words: 'Grow useful vocabulary and learn how words work.',
  'grammar-sentences': 'Build clear statements, questions and negative sentences.',
  'reading-writing': 'Move from sentences to paragraphs and practical writing.',
  communication: 'Practise listening, speaking and real-life conversations.',
  'fluency-mastery': 'Develop confident, accurate and flexible communication.',
}

export function CurriculumHub({ languageCode }: { languageCode: string }) {
  const { showError } = useToast()
  const [stages, setStages] = useState<Stage[]>([])
  const [languageStages, setLanguageStages] = useState<Record<string, LanguageStage>>({})
  const [modules, setModules] = useState<Module[]>([])
  const [moduleLessons, setModuleLessons] = useState<Record<string, CurriculumLesson[]>>({})
  const [progress, setProgress] = useState<Record<string, Progress>>({})
  const [loading, setLoading] = useState(true)
  const [activeModule, setActiveModule] = useState<Module | null>(null)
  const [activeLesson, setActiveLesson] = useState<CurriculumLesson | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [exerciseIndex, setExerciseIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [matchingAnswer, setMatchingAnswer] = useState<Record<string, string>>({})
  const [orderedAnswer, setOrderedAnswer] = useState<string[]>([])
  const [feedback, setFeedback] = useState<Result | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [busy, setBusy] = useState(false)
  const [speechMessage, setSpeechMessage] = useState('')
  const loadRequestId = useRef(0)

  const exercise = exercises[exerciseIndex] ?? null
  const lessonsForModule = activeModule ? moduleLessons[activeModule.id] ?? [] : []
  // Support both the current structured format and legacy "left::right" option rows.
  const matchingGroups = exercise?.exercise_type === 'matching'
    ? exercise.options.filter((item): item is MatchingOptionGroup => typeof item !== 'string')
    : []
  const legacyMatchingPairs = exercise?.exercise_type === 'matching'
    ? exercise.options.filter((item): item is string => typeof item === 'string').map(item => {
        const separator = item.indexOf('::')
        return separator < 0 ? null : { left: item.slice(0, separator), right: item.slice(separator + 2) }
      }).filter((pair): pair is { left: string; right: string } => Boolean(pair && pair.left && pair.right))
    : []
  const matchingLeftItems = matchingGroups.find(group => group.kind === 'left')?.items
    ?? legacyMatchingPairs.map(pair => pair.left)
  const matchingRightChoices = matchingGroups.find(group => group.kind === 'right')?.items
    ?? legacyMatchingPairs.map(pair => pair.right)

  async function loadCurriculum() {
    const requestId = ++loadRequestId.current
    const isStale = () => requestId !== loadRequestId.current
    setLoading(true)
    setStages([])
    setLanguageStages({})
    setModules([])
    setModuleLessons({})
    setProgress({})
    if (!supabase) { setLoading(false); return }
    try {
      const [stageResult, languageStageResult] = await Promise.all([
        supabase.from('curriculum_stages').select('stage_code,sort_order,title,description,proficiency_band,status').order('sort_order'),
        supabase.from('curriculum_language_stages').select('stage_code,display_title,description,status').eq('language_code', languageCode),
      ])
      if (isStale()) return
      if (stageResult.error) throw stageResult.error
      if (languageStageResult.error) throw languageStageResult.error
      const stageRows = (stageResult.data ?? []) as Stage[]
      const languageRows = (languageStageResult.data ?? []) as LanguageStage[]
      setStages(stageRows)
      const languageMap = Object.fromEntries(languageRows.map(row => [row.stage_code, row]))
      setLanguageStages(languageMap)

      const availableCodes = languageRows.filter(row => row.status === 'available').map(row => row.stage_code)
      if (!availableCodes.length) {
        setModules([])
        setModuleLessons({})
        setProgress({})
        return
      }
      const { data: moduleData, error: moduleError } = await supabase.from('curriculum_modules')
        .select('id,stage_code,module_code,title,description,sort_order,status')
        .eq('language_code', languageCode).in('stage_code', availableCodes).eq('status', 'available').order('sort_order')
      if (isStale()) return
      if (moduleError) throw moduleError
      const moduleRows = (moduleData ?? []) as Module[]
      setModules(moduleRows)
      const moduleIds = moduleRows.map(row => row.id)
      if (!moduleIds.length) {
        setModuleLessons({})
        setProgress({})
        return
      }
      const { data: linkData, error: linkError } = await supabase.from('curriculum_module_lessons')
        .select('module_id,lesson_id,sort_order').in('module_id', moduleIds).order('sort_order')
      if (isStale()) return
      if (linkError) throw linkError
      const links = (linkData ?? []) as { module_id: string; lesson_id: string; sort_order: number }[]
      const lessonIds = links.map(link => link.lesson_id)
      if (!lessonIds.length) {
        setModuleLessons({})
        setProgress({})
        return
      }
      const [lessonResult, progressResult] = await Promise.all([
        supabase.from('lessons').select('id,language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,content')
          .eq('language_code', languageCode).eq('is_published', true).in('id', lessonIds),
        supabase.from('lesson_progress').select('lesson_id,status').in('lesson_id', lessonIds),
      ])
      if (isStale()) return
      if (lessonResult.error) throw lessonResult.error
      if (progressResult.error) throw progressResult.error
      const lessonRows = (lessonResult.data ?? []) as CurriculumLesson[]
      const byId = Object.fromEntries(lessonRows.map(lesson => [lesson.id, lesson]))
      const grouped: Record<string, CurriculumLesson[]> = {}
      for (const link of links) {
        const lesson = byId[link.lesson_id]
        if (!lesson) continue
        grouped[link.module_id] ??= []
        grouped[link.module_id].push(lesson)
      }
      setModuleLessons(grouped)
      setProgress(Object.fromEntries(((progressResult.data ?? []) as Progress[]).map(item => [item.lesson_id, item])))
    } catch (error) {
      if (!isStale()) {
        setStages([])
        setLanguageStages({})
        setModules([])
        setModuleLessons({})
        setProgress({})
        console.error('Curriculum load failed:', error)
        showError('We couldn’t load the curriculum. Refresh the page and try again.', 'curriculum-map', 'Curriculum')
      }
    } finally {
      if (!isStale()) setLoading(false)
    }
  }

  useEffect(() => {
    setActiveModule(null)
    setActiveLesson(null)
    void loadCurriculum()
    return () => { loadRequestId.current += 1 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageCode])

  async function openLesson(lesson: CurriculumLesson) {
    if (!supabase) return
    setBusy(true)
    setAnswer('')
    setMatchingAnswer({})
    setOrderedAnswer([])
    setFeedback(null)
    setShowHint(false)
    setExerciseIndex(0)
    setSpeechMessage('')
    try {
      const { error: startError } = await supabase.rpc('start_lesson', { p_lesson_id: lesson.id })
      if (startError) throw startError
      const { data, error } = await supabase.from('lesson_exercises')
        .select('id,exercise_type,prompt,options,hint,position').eq('lesson_id', lesson.id).order('position')
      if (error) throw error
      setActiveLesson(lesson)
      setExercises((data ?? []) as Exercise[])
    } catch (error) {
      console.error('Foundation lesson could not be opened:', error)
      showError('This lesson could not be opened. Refresh and try again.', 'curriculum-map', 'Curriculum')
    } finally {
      setBusy(false)
    }
  }

  async function submitAnswer() {
    if (!supabase || !exercise) return
    let submittedAnswer: string | string[] | Record<string, string> = answer.trim()
    if (exercise.exercise_type === 'sentence_order') submittedAnswer = orderedAnswer
    if (exercise.exercise_type === 'matching') submittedAnswer = matchingAnswer
    const hasAnswer = exercise.exercise_type === 'matching'
      ? matchingLeftItems.length > 0 && matchingLeftItems.every(item => Boolean(matchingAnswer[item]))
      : exercise.exercise_type === 'sentence_order' ? orderedAnswer.length === exercise.options.length : Boolean(answer.trim())
    if (!hasAnswer) return
    setBusy(true)
    try {
      const { data, error } = await supabase.rpc('submit_lesson_exercise', { p_exercise_id: exercise.id, p_answer: submittedAnswer })
      if (error) throw error
      const result = (Array.isArray(data) ? data[0] : data) as Result
      setFeedback(result)
      setShowHint(false)
      if (result.is_correct) window.dispatchEvent(new Event('linguanest:activity-updated'))
      const ids = lessonsForModule.map(lesson => lesson.id)
      const { data: rows, error: progressError } = await supabase.from('lesson_progress')
        .select('lesson_id,status').in('lesson_id', ids)
      if (progressError) {
        console.error('Lesson progress refresh failed:', progressError)
      } else {
        setProgress(Object.fromEntries(((rows ?? []) as Progress[]).map(item => [item.lesson_id, item])))
      }
    } catch (error) {
      console.error('Foundation answer submission failed:', error)
      showError('We couldn’t check that answer. Please try again.', 'curriculum-map', 'Curriculum')
    } finally {
      setBusy(false)
    }
  }

  async function play(target?: string) {
    if (!activeLesson) return
    const listeningText: Record<string, string> = {
      'foundation-english-alphabet': 'A',
      'foundation-vowels-and-consonants': 'E',
      'foundation-first-letter-sounds': 'sun',
      'foundation-blend-sounds-into-words': 'map',
      'foundation-read-and-spell-first-words': 'book',
      'fr-foundation-accents-lesson': 'é',
      'fr-foundation-vowels-lesson': 'ou',
      'fr-foundation-consonants-lesson': 'ch',
      'fr-foundation-first-words-lesson': 'merci',
      'de-foundation-letters-lesson': 'ä',
      'de-foundation-vowels-lesson': 'ie',
      'de-foundation-consonants-lesson': 'sch',
      'de-foundation-first-words-lesson': 'ja',
      'es-foundation-letters-lesson': 'ñ',
      'es-foundation-vowels-lesson': 'a',
      'es-foundation-consonants-lesson': 'h',
      'es-foundation-first-words-lesson': 'hola',
      'ja-foundation-hiragana-lesson': 'あ',
      'ja-foundation-katakana-lesson': 'ア',
      'ja-foundation-syllables-lesson': 'か',
      'ja-foundation-first-kanji-lesson': '山',
      'ko-foundation-hangul-consonants-lesson': 'ㄱ',
      'ko-foundation-hangul-vowels-lesson': 'ㅏ',
      'ko-foundation-syllable-blocks-lesson': '가',
      'ko-foundation-first-words-lesson': '물',
      'ta-foundation-vowels-lesson': 'அ',
      'ta-foundation-consonants-lesson': 'க்',
      'ta-foundation-vowel-signs-lesson': 'கா',
      'ta-foundation-first-words-lesson': 'அம்மா',
      'hi-foundation-swar-lesson': 'अ',
      'hi-foundation-vyanjan-lesson': 'क',
      'hi-foundation-matra-lesson': 'का',
      'hi-foundation-first-words-lesson': 'पानी',
      'zh-foundation-pinyin-lesson': 'mā',
      'zh-foundation-tones-lesson': 'mǎ',
      'zh-foundation-characters-lesson': '人',
      'zh-foundation-first-words-lesson': '谢谢',
      'ar-foundation-letters-lesson': 'ا',
      'ar-foundation-letter-shapes-lesson': 'ب',
      'ar-foundation-short-vowels-lesson': 'بَ',
      'ar-foundation-first-words-lesson': 'نعم',
    }
    const phrase = target ?? listeningText[activeLesson.slug] ?? activeLesson.content.sections?.flatMap(section => section.examples ?? []).map(example => typeof example === 'string' ? example : example.target).find(Boolean)
    if (!phrase) return
    const result = await speakText(phrase, activeLesson.language_code)
    setSpeechMessage(result.ok ? '' : result.message)
  }

  const currentLessonIndex = activeLesson ? lessonsForModule.findIndex(lesson => lesson.id === activeLesson.id) : -1
  const nextLesson = activeLesson
    ? [...lessonsForModule.slice(currentLessonIndex + 1), ...lessonsForModule.slice(0, Math.max(0, currentLessonIndex))]
        .find(lesson => progress[lesson.id]?.status !== 'completed')
    : undefined

  if (loading) return <section id="curriculum-map" className="mt-10 rounded-3xl border border-[#e5ebe4] bg-white p-6 text-sm text-[#52665d]">Loading your curriculum…</section>

  if (activeLesson) return (
    <section id="curriculum-map" className="mt-10 rounded-3xl border border-[#d8e4dc] bg-white p-6 sm:p-8">
      <button type="button" onClick={() => { setActiveLesson(null); setExercises([]); setFeedback(null); setAnswer(''); setMatchingAnswer({}); setOrderedAnswer([]); setShowHint(false); setSpeechMessage('') }} className="inline-flex items-center gap-2 text-sm font-semibold text-[#176B73]"><ArrowLeft size={17} /> Back to {activeModule?.title ?? 'module'}</button>
      <p className="mt-6 text-xs font-bold uppercase tracking-wider text-[#176B73]">{stages.find(stage => stage.stage_code === activeModule?.stage_code)?.title ?? 'Learning'} · {languageCode.toUpperCase()}</p>
      <h2 className="mt-2 text-2xl font-bold">{activeLesson.title}</h2>
      <p className="mt-2 text-sm leading-6 text-[#52665d]">{activeLesson.summary}</p>
      <div className="mt-6 space-y-4">
        {(activeLesson.content.sections ?? []).map((section, index) => <article key={section.heading + index} className="rounded-2xl bg-[#f7f8f5] p-5">
          <h3 className="font-bold">{section.heading}</h3>
          <p className="mt-2 text-sm leading-7 text-[#52616b]">{section.body}</p>
          {section.examples?.length ? <div className="mt-4 space-y-2">{section.examples.map((example, exampleIndex) => { const target = typeof example === 'string' ? example : example.target; const translation = typeof example === 'string' ? '' : example.translation; return <div key={`${target}-${exampleIndex}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3"><div className="flex items-center gap-2"><span className="text-lg font-bold">{target}</span><button type="button" onClick={() => void play(target)} aria-label={`Hear ${target}`} className="rounded-full p-2 text-[#176B73]"><SpeakerHigh size={17}/></button></div>{translation && <span className="text-sm text-[#52665d]">{translation}</span>}</div> })}</div> : null}
        </article>)}
      </div>
      {speechMessage && <p role="status" className="mt-4 text-sm text-[#8d4938]">{speechMessage}</p>}
      {exercise && !feedback?.lesson_completed && <section className="mt-7 rounded-2xl border border-[#dce8df] bg-[#fbfcf9] p-5">
        <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase text-[#176B73]"><Target size={16}/> Practice</span><span className="text-xs font-semibold">Question {exerciseIndex + 1} of {exercises.length}</span></div>
        <h3 className="mt-4 text-lg font-bold">{exercise.prompt}</h3>
        {exercise.hint && <div className="mt-3"><button type="button" onClick={() => setShowHint(value => !value)} className="text-sm font-semibold text-[#176B73] underline">{showHint ? 'Hide hint' : 'Show hint'}</button>{showHint && <p className="mt-2 rounded-xl bg-[#eef5ef] p-3 text-sm">{exercise.hint}</p>}</div>}
        {exercise.exercise_type === 'listening' && <button type="button" onClick={() => void play(exercise.prompt.match(/[“"]([^”"]+)[”"]/u)?.[1])} className="mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"><Play size={15}/> Play sound</button>}
        {exercise.exercise_type === 'matching' && <div className="mt-4 space-y-3">{matchingLeftItems.map(item => <label key={item} className="grid gap-2 rounded-xl border border-[#e2e9e2] bg-white p-3 sm:grid-cols-2 sm:items-center"><span className="font-semibold">{item}</span><select value={matchingAnswer[item] ?? ''} disabled={Boolean(feedback?.is_correct) || busy} onChange={event => setMatchingAnswer(current => ({ ...current, [item]: event.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Choose a match</option>{matchingRightChoices.map(choice => <option key={choice} value={choice}>{choice}</option>)}</select></label>)}</div>}
        {exercise.exercise_type === 'sentence_order' && Array.isArray(exercise.options) && <div className="mt-4 space-y-3"><div className="flex min-h-12 flex-wrap gap-2 rounded-xl border border-dashed border-[#b9cfc0] bg-white p-3">{orderedAnswer.map((word, index) => <button key={`${word}-${index}`} type="button" disabled={Boolean(feedback?.is_correct) || busy} onClick={() => setOrderedAnswer(current => current.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg bg-[#eaf5ed] px-3 py-2 text-sm font-semibold">{word} ×</button>)}</div><div className="flex flex-wrap gap-2">{exercise.options.filter((word): word is string => typeof word === 'string' && (!orderedAnswer.includes(word) || exercise.options.filter(item => item === word).length > orderedAnswer.filter(item => item === word).length)).map((word, index) => <button key={`${word}-${index}`} type="button" disabled={Boolean(feedback?.is_correct) || busy} onClick={() => setOrderedAnswer(current => [...current, word])} className="rounded-lg border border-[#e2e9e2] bg-white px-3 py-2 text-sm font-semibold">{word}</button>)}</div><button type="button" onClick={() => setOrderedAnswer([])} disabled={!orderedAnswer.length || Boolean(feedback?.is_correct) || busy} className="text-xs font-semibold text-[#176B73] underline">Clear order</button></div>}
        {(exercise.exercise_type === 'multiple_choice' || exercise.exercise_type === 'listening') && Array.isArray(exercise.options) && exercise.options.length > 0 && <div className="mt-4 grid gap-2 sm:grid-cols-2">{exercise.options.filter((option): option is string => typeof option === 'string').map(option => <button key={option} type="button" disabled={Boolean(feedback?.is_correct) || busy} onClick={() => setAnswer(option)} className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold ${answer === option ? 'border-[#176B73] bg-[#eaf5ed]' : 'border-[#e2e9e2] bg-white'}`}>{option}</button>)}</div>}
        {exercise.exercise_type === 'fill_blank' && <input value={answer} onChange={event => setAnswer(event.target.value)} disabled={Boolean(feedback?.is_correct) || busy} placeholder="Type your answer" className="mt-4 w-full rounded-xl border px-4 py-3"/>}
        <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" onClick={() => void submitAnswer()} disabled={!(exercise.exercise_type === 'matching' ? matchingLeftItems.length > 0 && matchingLeftItems.every(item => Boolean(matchingAnswer[item])) : exercise.exercise_type === 'sentence_order' ? orderedAnswer.length === exercise.options.length : Boolean(answer.trim())) || busy || Boolean(feedback?.is_correct)} className="rounded-full bg-[#176B73] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Checking…' : 'Check answer'}</button>{feedback?.is_correct && exerciseIndex < exercises.length - 1 && <button type="button" onClick={() => { setExerciseIndex(value => value + 1); setAnswer(''); setMatchingAnswer({}); setOrderedAnswer([]); setFeedback(null); setShowHint(false) }} className="rounded-full bg-[#176B73] px-5 py-3 text-sm font-bold text-white">Next question <ArrowRight size={16}/></button>}</div>
        {feedback && !feedback.lesson_completed && <div className={`mt-4 rounded-xl p-4 text-sm leading-6 ${feedback.is_correct ? 'bg-[#eaf5ed] text-[#176B73]' : 'bg-[#fff3ed] text-[#8d4938]'}`}><p className="font-bold">{feedback.is_correct ? 'Correct — well done!' : 'Not quite. Let’s learn from this.'}</p><p className="mt-1">{feedback.explanation}</p>{!feedback.is_correct && feedback.correct_answer !== undefined && <p className="mt-2"><strong>Correct answer:</strong> {formatCorrectAnswer(feedback.correct_answer)}</p>}{!feedback.is_correct && exercise.hint && <p className="mt-2">Hint: {exercise.hint}</p>}</div>}
      </section>}
      {feedback?.lesson_completed && <section className="mt-7 rounded-2xl border border-[#b9d9c8] bg-[#f0f8f2] p-6" aria-live="polite"><p className="text-xs font-bold uppercase tracking-wider text-[#176B73]">Lesson results</p><h3 className="mt-2 text-2xl font-bold text-[#173f38]">Congratulations — you did it!</h3><p className="mt-2 text-sm leading-6 text-[#3f5d52]">You answered {feedback.completed_exercises} of {feedback.total_exercises} questions correctly. Your progress has been saved.</p><div className="mt-5 flex flex-wrap gap-3">{nextLesson ? <button type="button" onClick={() => void openLesson(nextLesson)} className="rounded-full bg-[#176B73] px-5 py-3 text-sm font-bold text-white">Next lesson <ArrowRight size={16}/></button> : <button type="button" onClick={() => { setActiveLesson(null); setActiveModule(null); setFeedback(null); void loadCurriculum() }} className="rounded-full bg-[#176B73] px-5 py-3 text-sm font-bold text-white">Back to curriculum <ArrowRight size={16}/></button>}</div></section>}
      {!exercise && <p className="mt-6 text-sm text-[#64776d]">Practice activities for this lesson are being prepared.</p>}
    </section>
  )

  return <section id="curriculum-map" className="mt-10 scroll-mt-28">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176B73]">Your long-term learning route</p><h2 className="mt-1 text-2xl font-bold">Curriculum map</h2><p className="mt-2 text-sm text-[#52665d]">A complete path from your first letters to confident communication.</p></div><span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#4e625a]">{languageCode.toUpperCase()} course</span></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      {stages.map(stage => {
        const languageStage = languageStages[stage.stage_code]
        const available = languageStage?.status === 'available'
        const stageModules = modules.filter(module => module.stage_code === stage.stage_code)
        const stageLessons = stageModules.flatMap(module => moduleLessons[module.id] ?? [])
        const done = stageLessons.filter(lesson => progress[lesson.id]?.status === 'completed').length
        return <article key={stage.stage_code} className={`rounded-2xl border p-5 ${available ? 'border-[#9fc9b4] bg-white' : 'border-[#e2e8e2] bg-[#fafbf8]'}`}>
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#176B73]">Stage {stage.sort_order} · {stage.proficiency_band}</p><h3 className="mt-2 text-lg font-bold">{languageStage?.display_title ?? stage.title}</h3><p className="mt-2 text-sm leading-6 text-[#52665d]">{languageStage?.description ?? stage.description}</p></div>{available ? <CheckCircle size={24} weight="fill" className="shrink-0 text-[#176B73]"/> : <LockKey size={22} className="shrink-0 text-[#9aa79e]"/>}</div>
          <p className="mt-3 text-xs text-[#687970]">{stageNotes[stage.stage_code] ?? ''}</p>
          {available ? <div className="mt-4 border-t border-[#edf0eb] pt-3"><div className="flex items-center justify-between text-xs font-semibold text-[#52665d]"><span>{stageModules.length} modules</span><span>{done}/{stageLessons.length} lessons complete</span></div>{stageModules.length ? stageModules.map(module => <div key={module.id} className="mt-3 rounded-xl border border-[#e3eae3] bg-[#fbfcf9] p-3"><div className="flex items-center justify-between gap-2"><div><p className="font-semibold text-[#20383a]">{module.title}</p><p className="mt-1 text-xs text-[#64776d]">{module.description}</p></div><span className="text-xs font-semibold text-[#52665d]">{(moduleLessons[module.id] ?? []).filter(lesson => progress[lesson.id]?.status === 'completed').length}/{(moduleLessons[module.id] ?? []).length}</span></div>{(moduleLessons[module.id] ?? []).map(lesson => <button key={lesson.id} type="button" onClick={() => { setActiveModule(module); void openLesson(lesson) }} disabled={busy} className="mt-2 flex w-full items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-left text-sm hover:bg-[#eef5ef]"><span>{lesson.title}</span>{progress[lesson.id]?.status === 'completed' ? <CheckCircle size={17} weight="fill" className="text-[#176B73]"/> : <ArrowRight size={16}/>}</button>)}</div>) : <p className="mt-3 text-sm text-[#64776d]">Lessons are being prepared for this stage.</p>}</div> : <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#f0f2ed] px-3 py-2 text-xs font-semibold text-[#65746b]">{languageStage?.status === 'in_development' ? 'In development' : 'Coming later'}</p>}
        </article>
      })}
    </div>
  </section>
}
