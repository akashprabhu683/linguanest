import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftIcon as ArrowLeft, ArrowRightIcon as ArrowRight, BookOpenTextIcon as BookOpenText, CheckCircleIcon as CheckCircle, ClockIcon as Clock, HeadphonesIcon as Headphones,
  PlayIcon as Play, SpeakerHighIcon as SpeakerHigh, TargetIcon as Target,
} from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'
import { speakText } from '../lib/speech'

type Category = { code: string; name: string; description: string; sort_order: number }
type Example = { target: string; translation: string }
type LessonSection = { heading: string; body: string; examples?: Example[] }
type LessonContent = { sections?: LessonSection[] }
type Lesson = {
  id: string; language_code: string; category_code: string; slug: string
  level: string; title: string; summary: string; estimated_minutes: number
  sort_order: number; content: LessonContent
}
type MatchingOptionGroup = { kind: 'left' | 'right'; items: string[] }
type Exercise = {
  id: string; exercise_type: 'multiple_choice' | 'fill_blank' | 'listening' | 'matching' | 'sentence_order'
  prompt: string; options: (string | MatchingOptionGroup)[]; hint: string | null; position: number
}
type Progress = {
  lesson_id: string; status: 'in_progress' | 'completed'
  attempt_count: number; correct_exercises: number
}
type SubmissionResult = {
  is_correct: boolean; explanation: string; completed_exercises: number
  total_exercises: number; lesson_completed: boolean; correct_answer?: unknown
}

const categoryIcons = [Target, BookOpenText, ArrowRight, SpeakerHigh, BookOpenText, Headphones]

function formatCorrectAnswer(value: unknown): string {
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value)
      if (Array.isArray(parsed)) return parsed.map(String).join(' ')
      if (parsed && typeof parsed === 'object') {
        return Object.entries(parsed as Record<string, unknown>).map(([key, answer]) => `${key} → ${String(answer)}`).join(' · ')
      }
    } catch {
      return value
    }
    return value
  }
  if (Array.isArray(value)) return value.map(String).join(' ')
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).map(([key, answer]) => `${key} → ${String(answer)}`).join(' · ')
  }
  return value == null ? '' : String(value)
}

function friendlyLearningError(error: unknown, fallback: string): string {
  const candidate = error as { message?: unknown; code?: unknown }
  const message = typeof candidate?.message === 'string' ? candidate.message : ''
  const code = typeof candidate?.code === 'string' ? candidate.code : ''

  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return "We couldn't connect to LinguaNest. Check your internet connection and try again."
  }
  if (code === '42501') {
    return "Your session may have expired or you may not have access to this lesson. Sign in again and retry."
  }
  if (code === '22023') {
    return "This lesson or exercise is no longer available. Return to the learning paths and refresh the page."
  }
  if (code.startsWith('PGRST')) {
    return "We couldn't process that request. Refresh the page and try again."
  }
  return fallback
}

export function LearningHub({ languageCode, preferredLevel = 'beginner', autoplayPronunciation = false, onCompletedCountChange }: { languageCode: string; preferredLevel?: string; autoplayPronunciation?: boolean; onCompletedCountChange?: (count: number) => void }) {
  const { showError } = useToast()
  const [categories, setCategories] = useState<Category[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [progress, setProgress] = useState<Record<string, Progress>>({})
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [exerciseIndex, setExerciseIndex] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const exercise = exercises[exerciseIndex] ?? null
  const matchingGroups = exercise?.exercise_type === 'matching'
    ? exercise.options.filter((item): item is MatchingOptionGroup => typeof item !== 'string')
    : []
  const legacyMatchingPairs = exercise?.exercise_type === 'matching'
    ? exercise.options.filter((item): item is string => typeof item === 'string').map((item) => {
        const separator = item.indexOf('::')
        return separator < 0 ? null : { left: item.slice(0, separator).trim(), right: item.slice(separator + 2).trim() }
      }).filter((pair): pair is { left: string; right: string } => Boolean(pair && pair.left && pair.right))
    : []
  const matchingLeftItems = matchingGroups.find((group) => group.kind === 'left')?.items
    ?? legacyMatchingPairs.map((pair) => pair.left)
  const matchingRightChoices = matchingGroups.find((group) => group.kind === 'right')?.items
    ?? legacyMatchingPairs.map((pair) => pair.right)
  const stringOptions = exercise
    ? exercise.options.filter((item): item is string => typeof item === 'string')
    : []
  const [answer, setAnswer] = useState('')
  const [matchingAnswers, setMatchingAnswers] = useState<Record<string, string>>({})
  const [orderedWords, setOrderedWords] = useState<string[]>([])
  const [feedback, setFeedback] = useState<SubmissionResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [speechMessage, setSpeechMessage] = useState('')
  const [selectedLevel, setSelectedLevel] = useState(preferredLevel)
  const lessonRequestId = useRef(0)

  useEffect(() => { setSelectedLevel(preferredLevel) }, [preferredLevel])

  async function loadLearningHub() {
    if (!supabase) return
    setLoading(true)
    try {
      const [categoryResult, lessonResult, progressResult] = await Promise.all([
        supabase.from('learning_categories').select('code,name,description,sort_order').order('sort_order'),
        supabase.from('lessons').select('id,language_code,category_code,slug,level,title,summary,estimated_minutes,sort_order,content')
          .eq('language_code', languageCode).eq('is_published', true).order('sort_order'),
        supabase.from('lesson_progress').select('lesson_id,status,attempt_count,correct_exercises'),
      ])
      if (categoryResult.error) showError(friendlyLearningError(categoryResult.error, 'We couldn’t load the learning categories. Please refresh and try again.'), 'learning-paths', 'Learning paths')
      else setCategories(categoryResult.data ?? [])
      const loadedLessons = (lessonResult.data ?? []) as Lesson[]
      if (lessonResult.error) showError(friendlyLearningError(lessonResult.error, 'We couldn’t load your lessons. Please refresh and try again.'), 'learning-paths', 'Learning paths')
      else setLessons(loadedLessons)
      if (progressResult.error) showError(friendlyLearningError(progressResult.error, 'We couldn’t load your learning progress. Please refresh and try again.'), 'learning-paths', 'Learning paths')
      else {
        const next: Record<string, Progress> = {}
        for (const item of (progressResult.data ?? []) as Progress[]) next[item.lesson_id] = item
        setProgress(next)
        onCompletedCountChange?.(loadedLessons.filter((lesson) => next[lesson.id]?.status === 'completed').length)
      }
    } catch (error) {
      console.error('Learning hub load failed:', error)
      showError(friendlyLearningError(error, 'We couldn’t load your learning area. Please refresh and try again.'), 'learning-paths', 'Learning paths')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadLearningHub()
    setSelectedLesson(null)
    setExercises([])
    setExerciseIndex(0)
    setShowHint(false)
    setFeedback(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageCode, onCompletedCountChange])

  const visibleLessons = useMemo(() => lessons.filter((lesson) => lesson.level === selectedLevel), [lessons, selectedLevel])
  const activeCategoryCode = selectedLesson?.category_code ?? categories.find(category => {
    const categoryLessons = visibleLessons.filter(lesson => lesson.category_code === category.code)
    return categoryLessons.length > 0 && !categoryLessons.every(lesson => progress[lesson.id]?.status === 'completed')
  })?.code ?? categories[0]?.code

  const lessonsByCategory = useMemo(() => {
    const grouped: Record<string, Lesson[]> = {}
    for (const lesson of visibleLessons) {
      grouped[lesson.category_code] ??= []
      grouped[lesson.category_code].push(lesson)
    }
    return grouped
  }, [visibleLessons])

  async function openLesson(lesson: Lesson) {
    if (!supabase) return
    const requestId = ++lessonRequestId.current
    setBusy(true)
    setFeedback(null)
    setSpeechMessage('')
    setAnswer('')
    setMatchingAnswers({})
    setOrderedWords([])
    try {
      const { error: startError } = await supabase.rpc('start_lesson', { p_lesson_id: lesson.id })
      if (requestId !== lessonRequestId.current) return
      if (startError) {
        showError(friendlyLearningError(startError, 'We couldn’t open this lesson. Please try again.'), 'learning-paths', 'Learning paths')
        return
      }
      const { data, error: exerciseError } = await supabase.from('lesson_exercises')
        .select('id,exercise_type,prompt,options,hint,position').eq('lesson_id', lesson.id).order('position')
      if (requestId !== lessonRequestId.current) return
      if (exerciseError) showError(friendlyLearningError(exerciseError, 'We couldn’t load this lesson’s activity. Please try again.'), 'lesson-content-area', 'Lesson activities')
      else {
        setSelectedLesson(lesson)
        setExercises((data ?? []) as Exercise[])
        setExerciseIndex(0)
        setShowHint(false)
      }
    } catch (error) {
      if (requestId === lessonRequestId.current) {
        console.error('Opening lesson failed:', error)
        showError(friendlyLearningError(error, 'We couldn’t open this lesson. Check your connection and try again.'), 'learning-paths', 'Learning paths')
      }
    } finally {
      if (requestId === lessonRequestId.current) setBusy(false)
    }
  }

  async function playPronunciation(target?: string) {
    if (!selectedLesson) return
    const phrase = target ?? selectedLesson.content.sections?.flatMap((section) => section.examples ?? [])
      .map((example) => example.target).find(Boolean)
    if (!phrase) {
      setSpeechMessage('No pronunciation example is available in this lesson.')
      return
    }
    setSpeechMessage('')
    const result = await speakText(phrase, selectedLesson.language_code)
    if (!result.ok) setSpeechMessage(result.message)
  }

  useEffect(() => {
    if (autoplayPronunciation && exercise?.exercise_type === 'listening' && selectedLesson) {
      playPronunciation()
    }
    // Speak once when a listening exercise becomes active.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise?.id, selectedLesson?.id, autoplayPronunciation])

  async function submitAnswer() {
    const submittedAnswer = exercise?.exercise_type === 'matching'
      ? JSON.stringify(matchingAnswers)
      : exercise?.exercise_type === 'sentence_order'
        ? JSON.stringify(orderedWords)
        : answer.trim()
    const hasAnswer = exercise?.exercise_type === 'matching'
      ? matchingLeftItems.length > 0 && matchingLeftItems.every((left) => Boolean(matchingAnswers[left]))
      : exercise?.exercise_type === 'sentence_order'
        ? orderedWords.length === stringOptions.length
        : Boolean(answer.trim())
    if (!supabase || !exercise || !hasAnswer) return
    setBusy(true)
    setFeedback(null)
    try {
      const { data, error: submitError } = await supabase.rpc('submit_lesson_exercise', {
        p_exercise_id: exercise.id, p_answer: exercise.exercise_type === 'matching' ? matchingAnswers : exercise.exercise_type === 'sentence_order' ? orderedWords : submittedAnswer,
      })
      if (submitError) {
        showError(friendlyLearningError(submitError, 'We couldn’t check your answer. Please try again.'), 'lesson-exercise', 'Your question')
        return
      }
      const result = (Array.isArray(data) ? data[0] : data) as SubmissionResult
      setFeedback(result)
      if (result.is_correct) window.dispatchEvent(new Event('linguanest:activity-updated'))
      setShowHint(false)
      const { data: progressRows, error: progressError } = await supabase.from('lesson_progress')
        .select('lesson_id,status,attempt_count,correct_exercises')
      if (!progressError) {
        const next: Record<string, Progress> = {}
        for (const item of (progressRows ?? []) as Progress[]) next[item.lesson_id] = item
        setProgress(next)
        onCompletedCountChange?.(lessons.filter((lesson) => next[lesson.id]?.status === 'completed').length)
      }
    } catch (error) {
      console.error('Answer submission failed:', error)
      showError(friendlyLearningError(error, 'We couldn’t check your answer. Check your connection and try again.'), 'lesson-exercise', 'Your question')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <section className="mt-10 border-2 border-[#1E1B4B] bg-white p-8 text-sm font-medium text-[#4C477A]">Loading your lessons…</section>

  if (selectedLesson) {
    const sections = selectedLesson.content.sections ?? []
    const categoryLessons = visibleLessons.filter(lesson => lesson.category_code === selectedLesson.category_code)
    const nextLesson = categoryLessons.find(lesson => lesson.id !== selectedLesson.id && progress[lesson.id]?.status !== 'completed')
    const categoryComplete = categoryLessons.length > 0 && categoryLessons.every(lesson => lesson.id === selectedLesson.id || progress[lesson.id]?.status === 'completed')
    const nextCategory = categoryComplete
      ? categories.find(category => category.code !== selectedLesson.category_code && (visibleLessons.some(lesson => lesson.category_code === category.code && progress[lesson.id]?.status !== 'completed')))
      : undefined
    const nextCategoryLesson = nextCategory
      ? visibleLessons.find(lesson => lesson.category_code === nextCategory.code && progress[lesson.id]?.status !== 'completed')
      : undefined
    const nextLevel = selectedLevel === 'beginner'
      ? 'elementary'
      : selectedLevel === 'elementary'
        ? 'intermediate'
        : selectedLevel === 'intermediate'
          ? 'advanced'
          : null
    const hasNextLevel = Boolean(nextLevel && lessons.some(lesson => lesson.level === nextLevel))
    return (
      <section id="lesson-content-area" tabIndex={-1} className="mt-10 border-2 border-[#1E1B4B] bg-white p-6 sm:p-8">
        <button onClick={() => { setSelectedLesson(null); setExercises([]); setExerciseIndex(0); setFeedback(null); setShowHint(false); setSpeechMessage('') }} className="inline-flex items-center gap-2 text-sm font-bold text-[#834DFB] hover:underline">
          <ArrowLeft size={17} /> Back to learning paths
        </button>
        <div className="mt-6 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Learning journey</p><p className="mt-1 text-sm font-bold text-[#1E1B4B]">Category {Math.max(1, categories.findIndex(category => category.code === selectedLesson.category_code) + 1)} of {categories.length} · {categories.find(category => category.code === selectedLesson.category_code)?.name ?? 'Current category'}</p></div><span className="border border-[#1E1B4B] bg-white px-3 py-1 font-mono text-xs font-bold text-[#1E1B4B]">{exercises.length ? `${exerciseIndex + (feedback?.is_correct ? 1 : 0)} / ${exercises.length} cleared` : 'Lesson in progress'}</span></div>
          <div className="mt-4 flex items-center gap-1.5">
            {categories.map((category, index) => {
              const categoryLessons = visibleLessons.filter(lesson => lesson.category_code === category.code)
              const completed = categoryLessons.length > 0 && categoryLessons.every(lesson => progress[lesson.id]?.status === 'completed')
              const current = category.code === selectedLesson.category_code
              return <div key={category.code} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <span className={`grid size-8 place-items-center border-2 text-xs font-extrabold transition-all ${completed ? 'border-[#1E1B4B] bg-[#834DFB] text-white' : current ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-white text-[#4C477A]'}`}>{completed ? <CheckCircle size={16} weight="fill" /> : index + 1}</span>
                <span className={`hidden max-w-full truncate text-[10px] font-bold sm:block ${current ? 'text-[#1E1B4B]' : 'text-[#4C477A]'}`}>{category.name}</span>
              </div>
            })}
          </div>
          <div className="mt-3 h-2 overflow-hidden border border-[#D4CCF7] bg-white"><div className="h-full bg-[#834DFB] transition-all duration-500" style={{ width: `${categories.length ? (categories.filter(category => { const categoryLessons = visibleLessons.filter(lesson => lesson.category_code === category.code); return categoryLessons.length > 0 && categoryLessons.every(lesson => progress[lesson.id]?.status === 'completed') }).length / categories.length) * 100 : 0}%` }} /></div>
        </div>
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">{selectedLesson.level} · {languageCode.toUpperCase()}</p>
            <h2 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B] sm:text-3xl">{selectedLesson.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4C477A]">{selectedLesson.summary}</p>
          </div>
          <span className="inline-flex items-center gap-2 border border-[#1E1B4B] bg-[#F5F3FF] px-3 py-2 font-mono text-xs font-bold text-[#1E1B4B]"><Clock size={15} /> {selectedLesson.estimated_minutes} min</span>
        </div>
        <div className="mt-7 space-y-5">
          {sections.map((section, index) => (
            <article key={section.heading + '-' + index} className="border border-[#D4CCF7] bg-[#F5F3FF] p-5 sm:p-6">
              <h3 className="font-bold text-[#1E1B4B]">{section.heading}</h3>
              <p dir="auto" className="mt-2 text-sm leading-7 text-[#4C477A]">{section.body}</p>
              {section.examples?.length ? <div className="mt-4 space-y-2">{section.examples.map((example) => (
                <div key={example.target + '-' + example.translation} className="flex flex-wrap items-center justify-between gap-2 border border-[#D4CCF7] bg-white px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2"><span dir="auto" className="font-bold text-[#1E1B4B]">{example.target}</span><button type="button" onClick={() => void playPronunciation(example.target)} aria-label={`Hear ${example.target}`} className="shrink-0 p-2 text-[#834DFB] hover:bg-[#F5F3FF]"><SpeakerHigh size={17} /></button></div>
                  <span className="text-sm font-medium text-[#4C477A]">{example.translation}</span>
                </div>
              ))}</div> : null}
            </article>
          ))}
        </div>
        {speechMessage && <p role="status" className="mt-4 border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B]">{speechMessage}</p>}
        {exercise && !feedback?.lesson_completed && (
          <section id="lesson-exercise" tabIndex={-1} className="mt-8 border-2 border-[#1E1B4B] bg-[#F9F8FF] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#834DFB]"><Target size={17} /> Check your understanding</div><span className="font-mono text-xs font-bold text-[#1E1B4B]">Question {exerciseIndex + 1} of {exercises.length}</span></div>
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
            <h3 className="mt-3 text-lg font-extrabold text-[#1E1B4B]">{exercise.prompt}</h3>
            {exercise.hint && <div className="mt-3"><button type="button" onClick={() => setShowHint((visible) => !visible)} className="text-sm font-bold text-[#834DFB] underline underline-offset-2">{showHint ? 'Hide hint' : 'Show hint'}</button>{showHint && <p className="mt-2 border border-[#D4CCF7] bg-white px-4 py-3 text-sm leading-6 text-[#4C477A]">{exercise.hint}</p>}</div>}
            {exercise.exercise_type === 'matching' ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-[#52665d]">Match each item on the left with its meaning.</p>
                {matchingLeftItems.map((left) => (
                  <div key={left} className="grid gap-2 border border-[#D4CCF7] bg-white p-3 text-sm sm:grid-cols-2 sm:items-center">
                    <div className="flex items-center gap-2">
                      <span dir="auto" className="font-semibold">{left}</span>
                      <button
                        type="button"
                        onClick={() => void playPronunciation(left)}
                        aria-label={`Hear ${left}`}
                        className="p-2 text-[#834DFB] hover:bg-[#F5F3FF]"
                      >
                        <SpeakerHigh size={17} />
                      </button>
                    </div>
                    <select
                      value={matchingAnswers[left] ?? ''}
                      disabled={Boolean(feedback?.is_correct) || busy}
                      onChange={(event) =>
                        setMatchingAnswers((current) => ({
                          ...current,
                          [left]: event.target.value,
                        }))
                      }
                      className="border-2 border-[#1E1B4B] bg-white p-2 text-sm font-semibold text-[#1E1B4B]"
                      aria-label={`Meaning for ${left}`}
                    >
                      <option value="">Choose a meaning</option>
                      {matchingRightChoices.map((meaning) => (
                        <option key={meaning} value={meaning}>{meaning}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            ) : exercise.exercise_type === 'sentence_order' ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-[#52665d]">Select the words in the correct order. Tap a selected word to remove it.</p>
                <div className="flex min-h-12 flex-wrap gap-2 border-2 border-dashed border-[#834DFB] bg-white p-3">
                  {orderedWords.map((word, index) => (
                    <button
                      type="button"
                      key={`${word}-${index}`}
                      onClick={() => setOrderedWords((current) => current.filter((_, i) => i !== index))}
                      disabled={Boolean(feedback?.is_correct) || busy}
                      className="border border-[#1E1B4B] bg-[#F0E100] px-3 py-2 text-sm font-bold text-[#1E1B4B]"
                    >
                      {word} ×
                    </button>
                  ))}
                  {orderedWords.length === 0 && (
                    <span className="text-sm text-[#64776d]">Your sentence will appear here.</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {stringOptions.map((word, index) => {
                    const used = orderedWords.filter((item) => item === word).length
                    const available = stringOptions.filter((item) => item === word).length

                    return (
                      <div key={`${word}-${index}`} className="flex items-center border-2 border-[#1E1B4B] bg-white">
                        <button
                          type="button"
                          onClick={() => setOrderedWords((current) =>
                            current.length < stringOptions.length ? [...current, word] : current
                          )}
                          disabled={Boolean(feedback?.is_correct) || busy || used >= available}
                          className="px-3 py-2 text-sm font-bold text-[#1E1B4B] disabled:opacity-40"
                          dir="auto"
                        >
                          {word}
                        </button>
                        <button
                          type="button"
                          onClick={() => void playPronunciation(word)}
                          aria-label={`Hear ${word}`}
                          className="p-2 text-[#834DFB] hover:bg-[#F5F3FF]"
                        >
                          <SpeakerHigh size={16} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : stringOptions.length > 0 ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {stringOptions.map((option, index) => (
                  <button
                    key={`${option}-${index}`}
                    type="button"
                    onClick={() => setAnswer(option)}
                    aria-pressed={answer === option}
                    disabled={Boolean(feedback?.is_correct) || busy}
                    className={
                      'border-2 px-4 py-3 text-left text-sm font-bold transition ' +
                      (answer === option
                        ? 'border-[#834DFB] bg-[#EDE9FE] text-[#1E1B4B]'
                        : 'border-[#D4CCF7] bg-white text-[#1E1B4B] hover:border-[#834DFB]')
                    }
                    dir="auto"
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : (
              <input
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Type your answer"
                disabled={Boolean(feedback?.is_correct) || busy}
                className="mt-4 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 text-[#1E1B4B] outline-none focus:border-[#834DFB]"
              />
            )}

            {exercise.exercise_type === 'listening' && (
              <button
                onClick={() => void playPronunciation()}
                className="mt-4 inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#ECE8FF]"
              >
                <Play size={16} weight="fill" /> Play pronunciation
              </button>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={() => void submitAnswer()}
                disabled={
                  !(
                    exercise.exercise_type === 'matching'
                      ? matchingLeftItems.length > 0 &&
                        matchingLeftItems.every((left) => Boolean(matchingAnswers[left]))
                      : exercise.exercise_type === 'sentence_order'
                        ? stringOptions.length > 0 && orderedWords.length === stringOptions.length
                        : Boolean(answer.trim())
                  ) ||
                  busy ||
                  Boolean(feedback?.is_correct)
                }
                className="ln-primary-action inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? 'Checking…' : 'Check answer'} <ArrowRight size={16} />
              </button>

              {feedback && (
                <span className={'inline-flex items-center gap-2 text-sm font-extrabold ' + (feedback.is_correct ? 'text-[#834DFB]' : 'text-[#991B1B]')}>
                  <CheckCircle size={17} />
                  {feedback.is_correct ? 'Correct answer' : 'Not quite — try again'}
                </span>
              )}

              {feedback?.is_correct && exerciseIndex < exercises.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setExerciseIndex((index) => index + 1)
                    setAnswer('')
                    setMatchingAnswers({})
                    setOrderedWords([])
                    setFeedback(null)
                    setShowHint(false)
                  }}
                  className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#1E1B4B] px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-white hover:bg-[#834DFB]"
                >
                  Next question <ArrowRight size={16} />
                </button>
              )}
            </div>
            {feedback && !feedback.lesson_completed && <div className={'mt-4 border-2 p-4 text-sm leading-6 ' + (feedback.is_correct ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]')}>
              <p className="font-extrabold">{feedback.is_correct ? 'Correct — well done!' : 'Not quite. Let’s learn from this.'}</p>
              <p className="mt-1">{feedback.explanation}</p>
              {!feedback.is_correct && feedback.correct_answer !== undefined && <p className="mt-2 border border-[#DC2626]/30 bg-white px-3 py-2"><span className="font-bold">Correct answer:</span> <span dir="auto">{formatCorrectAnswer(feedback.correct_answer)}</span></p>}
              {!feedback.is_correct && exercise.hint && <p className="mt-2"><span className="font-bold">Hint:</span> {exercise.hint}</p>}
              {!feedback.is_correct && <p className="mt-2 font-medium">Review the explanation, change your answer, and check again. Mistakes are part of learning.</p>}
              {feedback.is_correct && <p className="mt-2 font-medium">You’ve got it. Continue to the next question.</p>}
            </div>}
          </section>
        )}
        {feedback?.lesson_completed && (
          <section className="mt-8 border-2 border-[#1E1B4B] bg-[#F0E100] p-6 text-[#1E1B4B] sm:p-8" aria-live="polite">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center border-2 border-[#1E1B4B] bg-[#834DFB] text-white"><CheckCircle size={28} weight="fill" /></span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.15em]">Lesson results</p>
                <h3 className="font-display mt-1 text-2xl font-semibold">Congratulations — lesson complete!</h3>
                <p className="mt-2 text-sm font-medium leading-6">You answered {feedback.completed_exercises} out of {feedback.total_exercises} questions correctly. Your progress and rewards have been saved.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="border-2 border-[#1E1B4B] bg-white p-4"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Correct answers</p><p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">{feedback.completed_exercises}/{feedback.total_exercises}</p></div>
              <div className="border-2 border-[#1E1B4B] bg-white p-4"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Lesson accuracy</p><p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B] tabular-nums">{feedback.total_exercises ? Math.round(feedback.completed_exercises / feedback.total_exercises * 100) : 100}%</p></div>
              <div className="border-2 border-[#1E1B4B] bg-white p-4"><p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Progress</p><p className="mt-1 text-2xl font-extrabold text-[#834DFB]">Saved</p></div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              {nextLesson ? (
                <button type="button" onClick={() => void openLesson(nextLesson)} disabled={busy} className="ln-primary-action inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50">Next lesson <ArrowRight size={16} /></button>
              ) : nextCategoryLesson ? (
                <button type="button" onClick={() => void openLesson(nextCategoryLesson)} disabled={busy} className="ln-primary-action inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50">Category complete · Next: {nextCategory?.name} <ArrowRight size={16} /></button>
              ) : hasNextLevel && nextLevel ? (
                <button type="button" onClick={() => { setSelectedLesson(null); setExercises([]); setExerciseIndex(0); setFeedback(null); setSelectedLevel(nextLevel) }} className="ln-primary-action inline-flex items-center gap-2 px-5 py-3 text-sm font-extrabold uppercase tracking-wider capitalize">Continue to {nextLevel} <ArrowRight size={16} /></button>
              ) : (
                <p className="border border-[#1E1B4B] bg-white px-4 py-3 text-sm font-bold text-[#1E1B4B]">You’ve completed all lessons currently available at this level. More learning stages will extend your course.</p>
              )}
              <button type="button" onClick={() => { setSelectedLesson(null); setExercises([]); setExerciseIndex(0); setFeedback(null); setShowHint(false); setSpeechMessage('') }} className="border-2 border-[#1E1B4B] bg-white px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#ECE8FF]">Back to learning paths</button>
            </div>
          </section>
        )}
        {!exercise && !busy && !feedback?.lesson_completed && <p className="mt-6 border border-[#D4CCF7] bg-[#F5F3FF] p-4 text-sm text-[#4C477A]">This lesson has no exercise yet.</p>}
        
      </section>
    )
  }

  const totalCompleted = Object.values(progress).filter((item) => item.status === 'completed' && visibleLessons.some((lesson) => lesson.id === item.lesson_id)).length

  return (
    <section id="learning-paths" tabIndex={-1} className="mt-10 scroll-mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Explore and learn</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">Learning paths</h2><p className="mt-2 text-sm text-[#4C477A]">Choose a learning area and work through its lessons.</p></div>
        <div className="flex flex-wrap items-center gap-3"><label className="text-xs font-bold text-[#1E1B4B]">Learning level<select value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)} className="ml-2 border-2 border-[#1E1B4B] bg-white px-3 py-2 text-sm font-semibold capitalize text-[#1E1B4B]">{['beginner','elementary','intermediate','advanced'].map((value) => <option key={value} value={value}>{value}</option>)}</select></label><span className="border-2 border-[#1E1B4B] bg-white px-4 py-2 font-mono text-xs font-bold text-[#1E1B4B]">{totalCompleted} of {visibleLessons.length} completed</span></div>
      </div>
      
      {visibleLessons.length === 0 ? (
        <div className="mt-5 border-2 border-dashed border-[#834DFB] bg-white p-7 text-sm leading-6 text-[#4C477A]">No published lessons are available at this level yet. Choose another level or check back when more lessons are added.</div>
      ) : (
        <>
        <div className="mt-5 border-2 border-[#1E1B4B] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Your learning route</p><p className="mt-1 text-sm font-bold text-[#1E1B4B]">Move through each category checkpoint</p></div><span className="font-mono text-xs font-bold text-[#1E1B4B]">{categories.filter(category => { const items = visibleLessons.filter(lesson => lesson.category_code === category.code); return items.length > 0 && items.every(lesson => progress[lesson.id]?.status === 'completed') }).length} / {categories.length} categories complete</span></div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {categories.map((category, index) => {
              const categoryLessons = visibleLessons.filter(lesson => lesson.category_code === category.code)
              const completed = categoryLessons.length > 0 && categoryLessons.every(lesson => progress[lesson.id]?.status === 'completed')
              const current = category.code === activeCategoryCode
              const doneCount = categoryLessons.filter(lesson => progress[lesson.id]?.status === 'completed').length
              return <a key={category.code} href={`#category-${category.code}`} className={`min-w-[112px] flex-1 border-2 px-3 py-3 text-center transition ${current ? 'border-[#1E1B4B] bg-[#F0E100]' : completed ? 'border-[#1E1B4B] bg-[#EDE9FE]' : 'border-[#D4CCF7] bg-[#F9F8FF] hover:border-[#834DFB]'}`}><span className={`mx-auto grid size-7 place-items-center text-xs font-extrabold ${completed ? 'bg-[#834DFB] text-white' : current ? 'bg-[#1E1B4B] text-[#F0E100]' : 'border border-[#D4CCF7] bg-white text-[#4C477A]'}`}>{completed ? <CheckCircle size={15} weight="fill" /> : index + 1}</span><span className="mt-2 block truncate text-xs font-extrabold text-[#1E1B4B]">{category.name}</span><span className="mt-1 block font-mono text-[10px] font-bold text-[#4C477A]">{doneCount}/{categoryLessons.length}</span></a>
            })}
          </div>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category, index) => {
            const categoryLessons = lessonsByCategory[category.code] ?? []
            const Icon = categoryIcons[index % categoryIcons.length]
            return (
              <article id={`category-${category.code}`} key={category.code} className={`scroll-mt-28 border-2 bg-white p-5 transition ${category.code === activeCategoryCode ? 'border-[#1E1B4B] shadow-[6px_6px_0_0_#834DFB]' : 'border-[#1E1B4B]'}`}>
                <div className="flex items-center justify-between"><span className="grid size-11 place-items-center border-2 border-[#1E1B4B] bg-[#F5F3FF] text-[#834DFB]"><Icon size={23} /></span><span className="font-mono text-xs font-bold text-[#4C477A]">{categoryLessons.length} {categoryLessons.length === 1 ? 'lesson' : 'lessons'}</span></div>
                <h3 className="font-display mt-4 text-lg font-semibold text-[#1E1B4B]">{category.name}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-[#4C477A]">{category.description}</p>
                <div className="mt-4 border-t border-[#D4CCF7] pt-3">
                  {categoryLessons.length ? categoryLessons.map((lesson) => {
                    const itemProgress = progress[lesson.id]
                    return <button key={lesson.id} onClick={() => void openLesson(lesson)} disabled={busy} className="flex w-full items-center justify-between gap-3 px-2 py-3 text-left transition hover:bg-[#F5F3FF] disabled:opacity-50"><span><span className="block text-sm font-bold text-[#1E1B4B]">{lesson.title}</span><span className="mt-1 block text-xs text-[#4C477A]">{lesson.estimated_minutes} min · {lesson.level}</span></span>{itemProgress?.status === 'completed' ? <CheckCircle size={20} weight="fill" className="shrink-0 text-[#834DFB]" /> : <ArrowRight size={18} className="shrink-0 text-[#4C477A]" />}</button>
                  }) : <p className="px-2 py-3 text-xs text-[#4C477A]">More lessons coming soon</p>}
                </div>
              </article>
            )
          })}
        </div>
        </>
      )}
    </section>
  )
}
