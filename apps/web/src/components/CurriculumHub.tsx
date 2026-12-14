import { CustomSelect } from './CustomSelect'
import { LessonContentRenderer, type TeachingSection } from './LessonContentRenderer'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeftIcon as ArrowLeft, ArrowRightIcon as ArrowRight, CheckCircleIcon as CheckCircle, KeyboardIcon, LockKeyIcon as LockKey, MagnifyingGlassIcon as MagnifyingGlass, XIcon as X, SpeakerHighIcon as SpeakerHigh, TargetIcon as Target } from '@phosphor-icons/react'
import { filterCurriculumLessons, curriculumSearchMatches } from '../lib/curriculumSearch'
import { supabase } from '../lib/supabase'
import { speakText } from '../lib/speech'
import { SpeechHelp } from './SpeechHelp'
import { useToast } from './ToastProvider'
import { OnScreenKeyboard } from './OnScreenKeyboard'
import { LessonIntroCard } from './LessonIntroCard'
import { LessonCompletionPanel } from './LessonCompletionPanel'
import { buildCompletionSummary, buildLessonIntro, selectNextLesson, type ExerciseAttemptSummary } from '../lib/lessonExperience'

type Stage = { stage_code: string; sort_order: number; title: string; description: string; proficiency_band: string; status: string }
type LanguageStage = { stage_code: string; display_title: string; description: string; status: string }
type Module = { id: string; stage_code: string; module_code: string; title: string; description: string; sort_order: number; status: string }
type CurriculumLesson = { id: string; language_code: string; category_code: string; slug: string; level: string; title: string; summary: string; estimated_minutes: number; sort_order: number; content: { sections?: TeachingSection[] } }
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

export function CurriculumHub({ languageCode, autoplayPronunciation = false }: { languageCode: string; autoplayPronunciation?: boolean }) {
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
  const [speechHelp, setSpeechHelp] = useState<{ message: string; phrase: string } | null>(null)
  const [lessonSearch, setLessonSearch] = useState('')
  const [showKeyboard, setShowKeyboard] = useState(false)
  const [lessonStartedAt, setLessonStartedAt] = useState<number | null>(null)
  const [attemptCount, setAttemptCount] = useState(0)
  const [outcomes, setOutcomes] = useState<Record<string, ExerciseAttemptSummary>>({})
  const fillBlankInputRef = useRef<HTMLInputElement | null>(null)
  const loadRequestId = useRef(0)
  const lessonRequestId = useRef(0)

  const exercise = exercises[exerciseIndex] ?? null
  const stringOptions = exercise
    ? exercise.options.filter((item): item is string => typeof item === 'string')
    : []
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
    const requestId = ++lessonRequestId.current
    setBusy(true)
    setAnswer('')
    setMatchingAnswer({})
    setOrderedAnswer([])
    setFeedback(null)
    setShowHint(false)
    setExerciseIndex(0)
    setSpeechMessage('')
    setAttemptCount(0)
    setOutcomes({})
    try {
      const { error: startError } = await supabase.rpc('start_lesson', { p_lesson_id: lesson.id })
      if (requestId !== lessonRequestId.current) return
      if (startError) throw startError
      const { data, error } = await supabase.from('lesson_exercises')
        .select('id,exercise_type,prompt,options,hint,position').eq('lesson_id', lesson.id).order('position')
      if (requestId !== lessonRequestId.current) return
      if (error) throw error
      setActiveLesson(lesson)
      setLessonStartedAt(Date.now())
      setExercises((data ?? []) as Exercise[])
    } catch (error) {
      if (requestId === lessonRequestId.current) {
        console.error('Foundation lesson could not be opened:', error)
        showError('This lesson could not be opened. Refresh and try again.', 'curriculum-map', 'Curriculum')
      }
    } finally {
      if (requestId === lessonRequestId.current) setBusy(false)
    }
  }

  async function submitAnswer() {
    if (!supabase || !exercise) return
    let submittedAnswer: string | string[] | Record<string, string> = answer.trim()
    if (exercise.exercise_type === 'sentence_order') submittedAnswer = orderedAnswer
    if (exercise.exercise_type === 'matching') submittedAnswer = matchingAnswer
    const hasAnswer = exercise.exercise_type === 'matching'
      ? matchingLeftItems.length > 0 && matchingLeftItems.every(item => Boolean(matchingAnswer[item]))
      : exercise.exercise_type === 'sentence_order' ? orderedAnswer.length === stringOptions.length : Boolean(answer.trim())
    if (!hasAnswer) return
    setBusy(true)
    try {
      const { data, error } = await supabase.rpc('submit_lesson_exercise', { p_exercise_id: exercise.id, p_answer: submittedAnswer })
      if (error) throw error
      const result = (Array.isArray(data) ? data[0] : data) as Result
      setFeedback(result)
      setShowHint(false)
      setAttemptCount(c => c + 1)
      setOutcomes(curr => {
        const prev = curr[exercise.id]
        return {
          ...curr,
          [exercise.id]: {
            exerciseId: exercise.id,
            prompt: exercise.prompt,
            hadIncorrectAttempt: Boolean(prev?.hadIncorrectAttempt) || !result.is_correct,
            isCompleted: Boolean(prev?.isCompleted) || result.is_correct,
          },
        }
      })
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
    setSpeechMessage('')
    setSpeechHelp(null)
    const result = await speakText(phrase, activeLesson.language_code)
    if (!result.ok && result.reason === 'missing-voice') setSpeechHelp({ message: result.message, phrase })
    else if (!result.ok) setSpeechMessage(result.message)
  }

  useEffect(() => {
    if (autoplayPronunciation && exercise?.exercise_type === 'listening' && activeLesson) {
      void play(exercise.prompt.match(/[“"]([^”"]+)[”"]/u)?.[1])
    }
    // Speak once when a listening exercise becomes active.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise?.id, activeLesson?.id, autoplayPronunciation])

  const currentLessonIndex = activeLesson ? lessonsForModule.findIndex(lesson => lesson.id === activeLesson.id) : -1
  const previousLessonTitle = currentLessonIndex > 0 ? lessonsForModule[currentLessonIndex - 1]?.title : null
  const nextLesson = activeLesson
    ? selectNextLesson({
        lessons: lessonsForModule,
        currentLessonId: activeLesson.id,
        isCompleted: (id) => progress[id]?.status === 'completed',
        isUnlocked: () =>
          activeModule?.status === 'available' &&
          languageStages[activeModule.stage_code]?.status === 'available',
      })
    : null

  if (loading) return <section id="curriculum-map" className="mt-10 border-2 border-[#1E1B4B] bg-white p-6 text-sm font-medium text-[#4C477A]">Loading your curriculum…</section>

  if (activeLesson) return (
    <section id="curriculum-map" className="mt-10 border-2 border-[#1E1B4B] bg-white p-6 sm:p-8">
      <button type="button" onClick={() => { setActiveLesson(null); setExercises([]); setFeedback(null); setAnswer(''); setMatchingAnswer({}); setOrderedAnswer([]); setShowHint(false); setSpeechMessage(''); setSpeechHelp(null) }} className="inline-flex items-center gap-2 text-sm font-bold text-[#834DFB] hover:underline"><ArrowLeft size={17} /> Back to {activeModule?.title ?? 'module'}</button>
      <LessonIntroCard
        intro={buildLessonIntro(activeLesson, { totalExercises: exercises.length, prerequisiteTitle: previousLessonTitle })}
        eyebrow={stages.find(stage => stage.stage_code === activeModule?.stage_code)?.title ?? 'Learning'}
      />
      <div className="mt-6"><LessonContentRenderer sections={activeLesson.content.sections} onSpeak={(target) => { void play(target) }} /></div>
      {speechMessage && <p role="status" className="mt-4 border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B]">{speechMessage}</p>}
      {speechHelp && <SpeechHelp languageCode={activeLesson.language_code} message={speechHelp.message} onRetry={() => { void play(speechHelp.phrase) }} />}
      {exercise && !feedback?.lesson_completed && <section className="mt-7 border-2 border-[#1E1B4B] bg-[#F9F8FF] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#834DFB]"><Target size={16}/> Practice</span><span className="font-mono text-xs font-bold text-[#1E1B4B]">Question {exerciseIndex + 1} of {exercises.length}</span></div>
        <div className="mt-4" aria-label={`Question ${exerciseIndex + 1} of ${exercises.length}`}>
          <div className="flex items-center gap-1.5">
            {exercises.map((item, index) => {
              const cleared = index < exerciseIndex
              const current = index === exerciseIndex
              const correctNow = current && Boolean(feedback?.is_correct)
              return <span key={item.id} title={`Question ${index + 1}${cleared || correctNow ? ' completed' : current ? ' current' : ' upcoming'}`} className={`h-2.5 min-w-2.5 flex-1 transition-all duration-300 ${cleared || correctNow ? 'bg-[#834DFB]' : current ? 'border border-[#1E1B4B] bg-[#F0E100]' : 'bg-[#D4CCF7]'}`} />
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#4C477A]"><span>{exerciseIndex} completed</span><span>{exercises.length - exerciseIndex - (feedback?.is_correct ? 1 : 0)} remaining</span></div>
        </div>
        <h3 className="mt-4 text-lg font-extrabold text-[#1E1B4B]">{exercise.prompt}</h3>
        {exercise.hint && <div className="mt-3"><button type="button" onClick={() => setShowHint(value => !value)} className="text-sm font-bold text-[#834DFB] underline">{showHint ? 'Hide hint' : 'Show hint'}</button>{showHint && <p className="mt-2 border border-[#D4CCF7] bg-white p-3 text-sm text-[#4C477A]">{exercise.hint}</p>}</div>}
        {exercise.exercise_type === 'listening' && <button type="button" onClick={() => void play(exercise.prompt.match(/[“"]([^”"]+)[”"]/u)?.[1])} className="mt-4 inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF]"><SpeakerHigh size={17} weight="fill"/> Play sound</button>}
        {exercise.exercise_type === 'matching' && <div className="mt-4 space-y-3">{matchingLeftItems.map(item => <label key={item} className="grid gap-2 border border-[#D4CCF7] bg-white p-3 sm:grid-cols-2 sm:items-center"><span dir="auto" className="font-bold text-[#1E1B4B]">{item}</span><CustomSelect value={matchingAnswer[item] ?? ''} disabled={Boolean(feedback?.is_correct) || busy} onChange={value => setMatchingAnswer(current => ({ ...current, [item]: value }))} options={[{value:'',label:'Choose a match'},...matchingRightChoices.map(choice=>({value:choice,label:choice}))]} ariaLabel={'Match for '+item} compact /></label>)}</div>}
        {exercise.exercise_type === 'sentence_order' && stringOptions.length > 0 && <div className="mt-4 space-y-3"><div className="flex min-h-12 flex-wrap gap-2 border-2 border-dashed border-[#834DFB] bg-white p-3">{orderedAnswer.map((word, index) => <button key={`${word}-${index}`} type="button" disabled={Boolean(feedback?.is_correct) || busy} onClick={() => setOrderedAnswer(current => current.filter((_, itemIndex) => itemIndex !== index))} className="border border-[#1E1B4B] bg-[#F0E100] px-3 py-2 text-sm font-bold text-[#1E1B4B]" dir="auto">{word} ×</button>)}</div><div className="flex flex-wrap gap-2">{stringOptions.filter((word) => !orderedAnswer.includes(word) || stringOptions.filter(item => item === word).length > orderedAnswer.filter(item => item === word).length).map((word, index) => <button key={`${word}-${index}`} type="button" disabled={Boolean(feedback?.is_correct) || busy} onClick={() => setOrderedAnswer(current => [...current, word])} className="border-2 border-[#1E1B4B] bg-white px-3 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF]" dir="auto">{word}</button>)}</div><button type="button" onClick={() => setOrderedAnswer([])} disabled={!orderedAnswer.length || Boolean(feedback?.is_correct) || busy} className="text-xs font-bold text-[#834DFB] underline">Clear order</button></div>}
        {(exercise.exercise_type === 'multiple_choice' || exercise.exercise_type === 'listening') && stringOptions.length > 0 && <div className="mt-4 grid gap-2 sm:grid-cols-2">{stringOptions.map(option => <button key={option} type="button" disabled={Boolean(feedback?.is_correct) || busy} onClick={() => setAnswer(option)} dir="auto" className={`border-2 px-4 py-3 text-left text-sm font-bold transition ${answer === option ? 'border-[#834DFB] bg-[#EDE9FE] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-white text-[#1E1B4B] hover:border-[#834DFB]'}`}>{option}</button>)}</div>}
        {exercise.exercise_type === 'fill_blank' && (
          <div className="mt-4 space-y-2">
            <input ref={fillBlankInputRef} value={answer} onChange={event => setAnswer(event.target.value)} disabled={Boolean(feedback?.is_correct) || busy} placeholder="Type your answer" dir="auto" className="w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 text-[#1E1B4B]"/>
            <button type="button" onClick={() => setShowKeyboard(open => !open)} className="hidden items-center gap-2 border-2 border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#ECE8FF] [@media(hover:hover)_and_(pointer:fine)]:inline-flex">
              <KeyboardIcon size={16} /> {showKeyboard ? 'Hide keyboard' : 'Show keyboard'}
            </button>
            <OnScreenKeyboard
              languageCode={activeLesson.language_code}
              open={showKeyboard && !feedback?.lesson_completed}
              onClose={() => setShowKeyboard(false)}
              value={answer}
              onChangeValue={setAnswer}
              targetInputRef={fillBlankInputRef}
            />
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" onClick={() => void submitAnswer()} disabled={!(exercise.exercise_type === 'matching' ? matchingLeftItems.length > 0 && matchingLeftItems.every(item => Boolean(matchingAnswer[item])) : exercise.exercise_type === 'sentence_order' ? stringOptions.length > 0 && orderedAnswer.length === stringOptions.length : Boolean(answer.trim())) || busy || Boolean(feedback?.is_correct)} className="ln-primary-action px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50">{busy ? 'Checking…' : 'Check answer'}</button>{feedback && <span className={`inline-flex items-center gap-2 text-sm font-extrabold ${feedback.is_correct ? 'text-[#834DFB]' : 'text-[#991B1B]'}`}><CheckCircle size={17} /> {feedback.is_correct ? 'Correct answer' : 'Not quite — try again'}</span>}{feedback?.is_correct && exerciseIndex < exercises.length - 1 && <button type="button" onClick={() => { setExerciseIndex(value => value + 1); setAnswer(''); setMatchingAnswer({}); setOrderedAnswer([]); setFeedback(null); setShowHint(false) }} className="border-2 border-[#1E1B4B] bg-[#1E1B4B] px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-white hover:bg-[#834DFB]">Next question <ArrowRight size={16} className="inline"/></button>}</div>
        {feedback && !feedback.lesson_completed && <div className={`mt-4 border-2 p-4 text-sm leading-6 ${feedback.is_correct ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'}`}><p className="font-extrabold">{feedback.is_correct ? 'Correct — well done!' : 'Not quite. Let’s learn from this.'}</p><p className="mt-1">{feedback.explanation}</p>{!feedback.is_correct && feedback.correct_answer !== undefined && <p className="mt-2 border border-[#DC2626]/30 bg-white px-3 py-2"><strong>Correct answer:</strong> <span dir="auto">{formatCorrectAnswer(feedback.correct_answer)}</span></p>}{!feedback.is_correct && exercise.hint && <p className="mt-2"><strong>Hint:</strong> {exercise.hint}</p>}{!feedback.is_correct && <p className="mt-2 font-medium">Review the explanation, change your answer, and check again. Mistakes are part of learning.</p>}{feedback.is_correct && <p className="mt-2 font-medium">You’ve got it. Continue to the next question.</p>}</div>}
      </section>}
      {feedback?.lesson_completed && (
        <LessonCompletionPanel
          summary={buildCompletionSummary({
            exercisesAttempted: attemptCount,
            correctAnswers: feedback.completed_exercises,
            totalExercises: feedback.total_exercises,
            elapsedSeconds: lessonStartedAt ? (Date.now() - lessonStartedAt) / 1000 : null,
            exerciseOutcomes: Object.values(outcomes),
          })}
          nextLesson={nextLesson ? { title: nextLesson.title, summary: nextLesson.summary } : null}
          nextLabel="Next lesson"
          onContinue={() => { if (nextLesson) void openLesson(nextLesson) }}
          onBack={() => { setActiveLesson(null); setActiveModule(null); setFeedback(null); void loadCurriculum() }}
          backLabel="Back to curriculum"
          busy={busy}
          completionMessage="You have completed all lessons in this module."
        />
      )}
      {!exercise && <p className="mt-6 text-sm text-[#4C477A]">Practice activities for this lesson are being prepared.</p>}
    </section>
  )

  const normalizedSearch = lessonSearch.trim()
  const visibleStageResults = stages.map(stage => {
    const languageStage = languageStages[stage.stage_code]
    const stageModules = modules.filter(module => module.stage_code === stage.stage_code)
    const stageMatches = curriculumSearchMatches(normalizedSearch, [
      stage.title, stage.description, languageStage?.display_title ?? '', languageStage?.description ?? '',
    ])
    const filteredModules = stageModules.map(module => {
      const allLessons = moduleLessons[module.id] ?? []
      const moduleMatches = stageMatches || curriculumSearchMatches(normalizedSearch, [module.title, module.description])
      return { module, lessons: moduleMatches ? allLessons : filterCurriculumLessons(allLessons, normalizedSearch) }
    }).filter(item => item.lessons.length > 0)
    return { stage, languageStage, stageModules, filteredModules }
  }).filter(result => !normalizedSearch || result.filteredModules.length > 0)
  const searchResultCount = visibleStageResults.reduce((total, result) =>
    total + result.filteredModules.reduce((moduleTotal, item) => moduleTotal + item.lessons.length, 0), 0)

  return <section id="curriculum-map" className="mt-10 scroll-mt-28">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Your long-term learning route</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Curriculum map</h2><p className="mt-2 text-sm text-[#4C477A]">A complete path from your first letters to confident communication.</p></div><span className="border-2 border-[#1E1B4B] bg-white px-4 py-2 font-mono text-xs font-bold text-[#1E1B4B]">{languageCode.toUpperCase()} course</span></div>
    <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
      <label className="flex min-w-0 flex-1 items-center gap-3 border-2 border-[#1E1B4B] bg-white px-4 py-3">
        <MagnifyingGlass size={19} className="shrink-0 text-[#834DFB]" />
        <input value={lessonSearch} onChange={event => setLessonSearch(event.target.value)} placeholder="Find a lesson or module…" aria-label="Search curriculum lessons and modules" className="min-w-0 flex-1 bg-transparent text-sm text-[#1E1B4B] outline-none placeholder:text-[#777293]" />
        {lessonSearch && <button type="button" onClick={() => setLessonSearch('')} aria-label="Clear curriculum search" className="grid size-7 shrink-0 place-items-center text-[#834DFB] hover:bg-[#F5F3FF]"><X size={16}/></button>}
      </label>
      {normalizedSearch && <p role="status" aria-live="polite" className="text-xs font-bold text-[#4C477A]">{searchResultCount} matching {searchResultCount === 1 ? 'lesson' : 'lessons'}</p>}
    </div>
    {normalizedSearch && searchResultCount === 0 ? <div className="mt-5 border-2 border-dashed border-[#D4CCF7] bg-white px-5 py-10 text-center"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">No lessons found</h3><p className="mt-2 text-sm text-[#4C477A]">Try another lesson title, module name, or keyword.</p><button type="button" onClick={() => setLessonSearch('')} className="mt-4 border-2 border-[#1E1B4B] bg-[#F0E100] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Clear search</button></div> : <div className="mt-5 grid gap-5 lg:grid-cols-2">
      {visibleStageResults.map(({ stage, languageStage, stageModules, filteredModules }) => {
        const available = languageStage?.status === 'available'
        const stageLessons = stageModules.flatMap(module => moduleLessons[module.id] ?? [])
        const done = stageLessons.filter(lesson => progress[lesson.id]?.status === 'completed').length
        return <article key={stage.stage_code} className={`border-2 p-5 ${available ? 'border-[#1E1B4B] bg-white' : 'border-[#D4CCF7] bg-[#F9F8FF]'}`}>
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">Stage {stage.sort_order} · {stage.proficiency_band}</p><h3 className="font-display mt-2 text-lg font-semibold text-[#1E1B4B]">{languageStage?.display_title ?? stage.title}</h3><p className="mt-2 text-sm leading-6 text-[#4C477A]">{languageStage?.description ?? stage.description}</p></div>{available ? <CheckCircle size={24} weight="fill" className="shrink-0 text-[#834DFB]"/> : <LockKey size={22} className="shrink-0 text-[#666194]"/>}</div>
          <p className="mt-3 text-xs text-[#4C477A]">{stageNotes[stage.stage_code] ?? ''}</p>
          {available ? <div className="mt-4 border-t border-[#D4CCF7] pt-3"><div className="flex items-center justify-between text-xs font-bold text-[#1E1B4B]"><span>{stageModules.length} modules</span><span className="font-mono">{done}/{stageLessons.length} lessons complete</span></div>{filteredModules.length ? filteredModules.map(({ module, lessons: matchingLessons }) => <div key={module.id} className="mt-3 border border-[#D4CCF7] bg-[#F5F3FF] p-3"><div className="flex items-center justify-between gap-2"><div><p className="font-bold text-[#1E1B4B]">{module.title}</p><p className="mt-1 text-xs text-[#4C477A]">{module.description}</p></div><span className="font-mono text-xs font-bold text-[#834DFB]">{(moduleLessons[module.id] ?? []).filter(lesson => progress[lesson.id]?.status === 'completed').length}/{(moduleLessons[module.id] ?? []).length}</span></div>{matchingLessons.map(lesson => <button key={lesson.id} type="button" onClick={() => { setActiveModule(module); void openLesson(lesson) }} disabled={busy} className="mt-2 flex w-full items-center justify-between gap-3 border border-[#D4CCF7] bg-white px-3 py-2 text-left text-sm font-semibold text-[#1E1B4B] hover:border-[#834DFB] hover:bg-[#ECE8FF]"><span>{lesson.title}</span>{progress[lesson.id]?.status === 'completed' ? <CheckCircle size={17} weight="fill" className="text-[#834DFB]"/> : <ArrowRight size={16}/>}</button>)}</div>) : <p className="mt-3 text-sm text-[#4C477A]">No lessons in this stage match your search.</p>}</div> : <p className="mt-4 inline-flex items-center gap-2 border border-[#D4CCF7] bg-white px-3 py-1.5 text-xs font-bold text-[#4C477A]">{languageStage?.status === 'in_development' ? 'In development' : 'Coming later'}</p>}
        </article>
      })}
    </div>}
  </section>
}
