import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRight, BookOpenText, CheckCircle, Clock, Headphones,
  Play, SpeakerHigh, Target,
} from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'

type Category = { code: string; name: string; description: string; sort_order: number }
type Example = { target: string; translation: string }
type LessonSection = { heading: string; body: string; examples?: Example[] }
type LessonContent = { sections?: LessonSection[] }
type Lesson = {
  id: string; language_code: string; category_code: string; slug: string
  level: string; title: string; summary: string; estimated_minutes: number
  sort_order: number; content: LessonContent
}
type Exercise = {
  id: string; exercise_type: 'multiple_choice' | 'fill_blank' | 'listening' | 'matching' | 'sentence_order'
  prompt: string; options: string[]; hint: string | null; position: number
}
type Progress = {
  lesson_id: string; status: 'in_progress' | 'completed'
  attempt_count: number; correct_exercises: number
}
type SubmissionResult = {
  is_correct: boolean; explanation: string; completed_exercises: number
  total_exercises: number; lesson_completed: boolean
}

const categoryIcons = [Target, BookOpenText, ArrowRight, SpeakerHigh, BookOpenText, Headphones]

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

const speechLocaleByLanguage: Record<string, string> = {
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ta: 'ta-IN',
  hi: 'hi-IN',
  zh: 'zh-CN',
  ar: 'ar-SA',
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
  const [answer, setAnswer] = useState('')
  const [matchingAnswers, setMatchingAnswers] = useState<Record<string, string>>({})
  const [orderedWords, setOrderedWords] = useState<string[]>([])
  const [feedback, setFeedback] = useState<SubmissionResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [speechMessage, setSpeechMessage] = useState('')
  const [selectedLevel, setSelectedLevel] = useState(preferredLevel)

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
    setBusy(true)
    setFeedback(null)
    setSpeechMessage('')
    setAnswer('')
    setMatchingAnswers({})
    setOrderedWords([])
    setSelectedLesson(lesson)
    try {
      const { error: startError } = await supabase.rpc('start_lesson', { p_lesson_id: lesson.id })
      if (startError) {
        showError(friendlyLearningError(startError, 'We couldn’t open this lesson. Please try again.'), 'learning-paths', 'Learning paths')
        return
      }
      const { data, error: exerciseError } = await supabase.from('lesson_exercises')
        .select('id,exercise_type,prompt,options,hint,position').eq('lesson_id', lesson.id).order('position')
      if (exerciseError) showError(friendlyLearningError(exerciseError, 'We couldn’t load this lesson’s activity. Please try again.'), 'lesson-content-area', 'Lesson activities')
      else {
        setExercises((data ?? []) as Exercise[])
        setExerciseIndex(0)
        setShowHint(false)
      }
    } catch (error) {
      console.error('Opening lesson failed:', error)
      showError(friendlyLearningError(error, 'We couldn’t open this lesson. Check your connection and try again.'), 'learning-paths', 'Learning paths')
    } finally {
      setBusy(false)
    }
  }

  function playPronunciation() {
    if (!selectedLesson) return
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setSpeechMessage('Speech playback is not supported in this browser.')
      return
    }
    const locale = speechLocaleByLanguage[selectedLesson.language_code]
    if (!locale) {
      setSpeechMessage('Speech playback is not configured for this language yet.')
      return
    }
    const phrase = selectedLesson.content.sections?.flatMap((section) => section.examples ?? [])
      .map((example) => example.target).find(Boolean)
    if (!phrase) {
      setSpeechMessage('No pronunciation example is available in this lesson.')
      return
    }
    const languagePrefix = locale.split('-')[0].toLowerCase()
    const voices = window.speechSynthesis.getVoices()
    const voice = voices.find((item) => item.lang.toLowerCase() === locale.toLowerCase())
      ?? voices.find((item) => item.lang.toLowerCase().startsWith(languagePrefix + '-'))
    if (!voice) {
      setSpeechMessage('No ' + locale + ' speech voice is available in this browser.')
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(phrase)
    utterance.lang = locale
    utterance.voice = voice
    utterance.onerror = () => setSpeechMessage('Speech playback could not be started. Check your browser audio settings.')
    setSpeechMessage('')
    window.speechSynthesis.speak(utterance)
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
      ? Object.keys(matchingAnswers).length === exercise.options.length && Object.values(matchingAnswers).every(Boolean)
      : exercise?.exercise_type === 'sentence_order'
        ? orderedWords.length === exercise.options.length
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

  if (loading) return <section className="mt-10 rounded-3xl border border-[#e5ebe4] bg-white p-8 text-sm text-[#71817b]">Loading your lessons…</section>

  if (selectedLesson) {
    const sections = selectedLesson.content.sections ?? []
    return (
      <section id="lesson-content-area" tabIndex={-1} className="mt-10 rounded-3xl border border-[#e5ebe4] bg-white p-6 sm:p-8">
        <button onClick={() => { setSelectedLesson(null); setExercises([]); setExerciseIndex(0); setFeedback(null); setShowHint(false); setSpeechMessage('') }} className="inline-flex items-center gap-2 text-sm font-semibold text-[#28645c] hover:underline">
          <ArrowLeft size={17} /> Back to learning paths
        </button>
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#398078]">{selectedLesson.level} · {languageCode.toUpperCase()}</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">{selectedLesson.title}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#71817b]">{selectedLesson.summary}</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#f2f5ef] px-3 py-2 text-xs font-semibold text-[#687875]"><Clock size={15} /> {selectedLesson.estimated_minutes} min</span>
        </div>
        <div className="mt-7 space-y-5">
          {sections.map((section, index) => (
            <article key={section.heading + '-' + index} className="rounded-2xl bg-[#f7f8f5] p-5 sm:p-6">
              <h3 className="font-bold">{section.heading}</h3>
              <p dir="auto" className="mt-2 text-sm leading-7 text-[#52616b]">{section.body}</p>
              {section.examples?.length ? <div className="mt-4 space-y-2">{section.examples.map((example) => (
                <div key={example.target + '-' + example.translation} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5ebe4] bg-white px-4 py-3">
                  <span dir="auto" className="font-semibold text-[#20383a]">{example.target}</span>
                  <span className="text-sm text-[#71817b]">{example.translation}</span>
                </div>
              ))}</div> : null}
            </article>
          ))}
        </div>
        {exercise && (
          <section id="lesson-exercise" tabIndex={-1} className="mt-8 rounded-2xl border border-[#dce8df] bg-[#fbfcf9] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#398078]"><Target size={17} /> Check your understanding</div><span className="text-xs font-semibold text-[#71817b]">Question {exerciseIndex + 1} of {exercises.length}</span></div>
            <h3 className="mt-3 text-lg font-bold">{exercise.prompt}</h3>
            {exercise.hint && <div className="mt-3"><button type="button" onClick={() => setShowHint((visible) => !visible)} className="text-sm font-semibold text-[#28645c] underline underline-offset-2">{showHint ? 'Hide hint' : 'Show hint'}</button>{showHint && <p className="mt-2 rounded-xl bg-[#eef5ef] px-4 py-3 text-sm leading-6 text-[#52616b]">{exercise.hint}</p>}</div>}
            {exercise.exercise_type === 'matching' ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-[#71817b]">Match each item on the left with its meaning.</p>
                {exercise.options.map((pair) => {
                  const [left] = pair.split('::').map((part) => part.trim())
                  return <label key={pair} className="grid gap-2 rounded-xl border border-[#e2e9e2] bg-white p-3 text-sm sm:grid-cols-2 sm:items-center">
                    <span dir="auto" className="font-semibold">{left}</span>
                    <select value={matchingAnswers[left] ?? ''} disabled={Boolean(feedback?.is_correct) || busy} onChange={(event) => setMatchingAnswers((current) => ({ ...current, [left]: event.target.value }))} className="rounded-lg border border-[#d7dfd9] bg-white p-2" aria-label={`Meaning for ${left}`}>
                      <option value="">Choose a meaning</option>
                      {exercise.options.map((item) => item.split('::')[1]?.trim()).filter(Boolean).map((meaning) => <option key={meaning} value={meaning}>{meaning}</option>)}
                    </select>
                  </label>
                })}
              </div>
            ) : exercise.exercise_type === 'sentence_order' ? (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-[#71817b]">Select the words in the correct order. Tap a selected word to remove it.</p>
                <div className="flex min-h-12 flex-wrap gap-2 rounded-xl border border-dashed border-[#cbd9ce] bg-white p-3">
                  {orderedWords.map((word, index) => <button type="button" key={`${word}-${index}`} onClick={() => setOrderedWords((current) => current.filter((_, i) => i !== index))} disabled={Boolean(feedback?.is_correct) || busy} className="rounded-lg bg-[#eaf5ed] px-3 py-2 text-sm font-semibold text-[#143f43]">{word} ×</button>)}
                  {orderedWords.length === 0 && <span className="text-sm text-[#9aa59f]">Your sentence will appear here.</span>}
                </div>
                <div className="flex flex-wrap gap-2">{exercise.options.map((word, index) => {
                  const used = orderedWords.filter((item) => item === word).length
                  const available = exercise.options.filter((item) => item === word).length
                  return <button type="button" key={`${word}-${index}`} onClick={() => setOrderedWords((current) => current.length < exercise.options.length ? [...current, word] : current)} disabled={Boolean(feedback?.is_correct) || busy || used >= available} className="rounded-xl border border-[#d7dfd9] bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40" dir="auto">{word}</button>
                })}</div>
              </div>
            ) : exercise.options.length > 0 ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">{exercise.options.map((option) => (
                <button key={option} type="button" onClick={() => setAnswer(option)} aria-pressed={answer === option} disabled={Boolean(feedback?.is_correct) || busy} className={'rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ' + (answer === option ? 'border-[#398078] bg-[#eaf5ed] text-[#143f43]' : 'border-[#e2e9e2] bg-white hover:border-[#9ac8b6]')} dir="auto">{option}</button>
              ))}</div>
            ) : (
              <input value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Type your answer" disabled={Boolean(feedback?.is_correct) || busy} className="mt-4 w-full rounded-xl border border-[#d7dfd9] bg-white px-4 py-3 outline-none focus:border-[#398078] focus:ring-2 focus:ring-[#398078]/15" />
            )}
            {exercise.exercise_type === 'listening' && <><button onClick={playPronunciation} className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] bg-white px-4 py-2 text-sm font-semibold text-[#28645c]"><Play size={16} weight="fill" /> Play pronunciation</button>{speechMessage && <p role="status" className="mt-2 text-sm text-[#71817b]">{speechMessage}</p>}</>}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button onClick={() => void submitAnswer()} disabled={!(exercise.exercise_type === 'matching' ? Object.keys(matchingAnswers).length === exercise.options.length && Object.values(matchingAnswers).every(Boolean) : exercise.exercise_type === 'sentence_order' ? orderedWords.length === exercise.options.length : Boolean(answer.trim())) || busy || Boolean(feedback?.is_correct)} className="inline-flex items-center gap-2 rounded-full bg-[#143f43] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#205b59] disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Checking…' : 'Check answer'} <ArrowRight size={16} /></button>
              {feedback && <span className={'inline-flex items-center gap-2 text-sm font-semibold ' + (feedback.is_correct ? 'text-[#28645c]' : 'text-[#a34a37]')}><CheckCircle size={17} /> {feedback.is_correct ? 'Correct answer' : 'Not quite — try again'}</span>}
              {feedback?.is_correct && exerciseIndex < exercises.length - 1 && <button type="button" onClick={() => { setExerciseIndex((index) => index + 1); setAnswer(''); setMatchingAnswers({}); setOrderedWords([]); setFeedback(null); setShowHint(false) }} className="inline-flex items-center gap-2 rounded-full bg-[#28645c] px-5 py-3 text-sm font-bold text-white hover:bg-[#205b59]">Next question <ArrowRight size={16} /></button>}
            </div>
            {feedback && <div className={'mt-4 rounded-xl p-4 text-sm leading-6 ' + (feedback.is_correct ? 'bg-[#eaf5ed] text-[#28645c]' : 'bg-[#fff3ed] text-[#8d4938]')}><p>{feedback.explanation}</p>{feedback.lesson_completed && <p className="mt-2 font-bold">Lesson completed. Your progress has been saved.</p>}</div>}
          </section>
        )}
        {!exercise && !busy && <p className="mt-6 rounded-xl bg-[#f7f8f5] p-4 text-sm text-[#71817b]">This lesson has no exercise yet.</p>}
        
      </section>
    )
  }

  const totalCompleted = Object.values(progress).filter((item) => item.status === 'completed' && visibleLessons.some((lesson) => lesson.id === item.lesson_id)).length

  return (
    <section id="learning-paths" tabIndex={-1} className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#398078]">Explore and learn</p><h2 className="mt-1 text-2xl font-bold">Learning paths</h2><p className="mt-2 text-sm text-[#7a8983]">Choose a learning area and work through its lessons.</p></div>
        <div className="flex flex-wrap items-center gap-3"><label className="text-xs font-semibold text-[#687875]">Learning level<select value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)} className="ml-2 rounded-xl border border-[#dce3dc] bg-white px-3 py-2 text-sm capitalize">{['beginner','elementary','intermediate','advanced'].map((value) => <option key={value} value={value}>{value}</option>)}</select></label><span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#687875]">{totalCompleted} of {visibleLessons.length} lessons completed</span></div>
      </div>
      
      {visibleLessons.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[#cbd9ce] bg-white p-7 text-sm leading-6 text-[#71817b]">No published lessons are available at this level yet. Choose another level or check back when more lessons are added.</div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category, index) => {
            const categoryLessons = lessonsByCategory[category.code] ?? []
            const Icon = categoryIcons[index % categoryIcons.length]
            return (
              <article key={category.code} className="rounded-2xl border border-[#e5ebe4] bg-white p-5">
                <div className="flex items-center justify-between"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf5ed] text-[#398078]"><Icon size={23} /></span><span className="text-xs font-semibold text-[#8a9993]">{categoryLessons.length} {categoryLessons.length === 1 ? 'lesson' : 'lessons'}</span></div>
                <h3 className="mt-4 text-lg font-bold">{category.name}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-[#71817b]">{category.description}</p>
                <div className="mt-4 border-t border-[#edf0eb] pt-3">
                  {categoryLessons.length ? categoryLessons.map((lesson) => {
                    const itemProgress = progress[lesson.id]
                    return <button key={lesson.id} onClick={() => void openLesson(lesson)} disabled={busy} className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-[#f7f8f5] disabled:opacity-50"><span><span className="block text-sm font-semibold text-[#20383a]">{lesson.title}</span><span className="mt-1 block text-xs text-[#8a9993]">{lesson.estimated_minutes} min · {lesson.level}</span></span>{itemProgress?.status === 'completed' ? <CheckCircle size={20} weight="fill" className="shrink-0 text-[#398078]" /> : <ArrowRight size={18} className="shrink-0 text-[#8a9993]" />}</button>
                  }) : <p className="px-2 py-3 text-xs text-[#9aa59f]">More lessons coming soon</p>}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
