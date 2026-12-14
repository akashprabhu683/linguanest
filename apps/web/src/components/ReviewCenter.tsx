import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowCounterClockwiseIcon as ArrowCounterClockwise,
  ArrowRightIcon as ArrowRight,
  BookOpenTextIcon as BookOpenText,
  CheckCircleIcon as CheckCircle,
  LightbulbIcon as Lightbulb,
  PlayIcon as Play,
  SpeakerHighIcon as SpeakerHigh,
  TargetIcon as Target,
  WarningCircleIcon as WarningCircle,
} from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { speakText } from '../lib/speech'
import { useToast } from './ToastProvider'
import {
  partitionReviewCandidates,
  partitionVocabularyProgress,
  rankReviewCandidates,
  summarizeReviewSession,
  type ReviewAttemptRecord,
  type ReviewCandidate,
  type ReviewExerciseMetadata,
  type ReviewMatchingGroup,
  type ReviewSessionOutcome,
  type VocabularyReviewItem,
} from '../lib/adaptiveReview'

type SubmissionResult = {
  is_correct: boolean
  expected_answer: string | null
  explanation: string | null
  lesson_completed: boolean
  xp_awarded: number
}

function isMatchingGroup(item: string | ReviewMatchingGroup): item is ReviewMatchingGroup {
  return typeof item === 'object' && item !== null && 'kind' in item && Array.isArray(item.items)
}

export function ReviewCenter({
  languageCode,
  autoplayPronunciation = false,
  initialExerciseId = null,
}: {
  languageCode: string
  autoplayPronunciation?: boolean
  initialExerciseId?: string | null
}) {
  const { showError, showFeedback } = useToast()
  const [loading, setLoading] = useState(Boolean(languageCode))
  const [error, setError] = useState<string | null>(null)
  const [candidates, setCandidates] = useState<ReviewCandidate[]>([])
  const [vocabItems, setVocabItems] = useState<VocabularyReviewItem[]>([])
  const [reviewedInSessionIds, setReviewedInSessionIds] = useState<string[]>([])
  const [sessionOutcomes, setSessionOutcomes] = useState<Record<string, ReviewSessionOutcome>>({})

  // Practice session state
  const [practiceActive, setPracticeActive] = useState(false)
  const [practiceQueue, setPracticeQueue] = useState<ReviewCandidate[]>([])
  const [practiceIndex, setPracticeIndex] = useState(0)
  const [practiceCompleted, setPracticeCompleted] = useState(false)

  // Exercise input state
  const [answer, setAnswer] = useState('')
  const [matchingAnswers, setMatchingAnswers] = useState<Record<string, string>>({})
  const [orderedWords, setOrderedWords] = useState<string[]>([])
  const [feedback, setFeedback] = useState<SubmissionResult | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [busy, setBusy] = useState(false)
  const [updatingVocabId, setUpdatingVocabId] = useState<string | null>(null)
  const loadRequestId = useRef(0)
  const autoOpenedExerciseId = useRef<string | null>(null)

  const loadReviewData = useCallback(async () => {
    const requestId = ++loadRequestId.current
    if (!supabase || !languageCode) {
      setCandidates([])
      setVocabItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [
        { data: attemptsData, error: attemptsError },
        { data: lessonsData, error: lessonsError },
        { data: categoriesData, error: categoriesError },
        { data: exercisesData, error: exercisesError },
        { data: progressData, error: progressError },
        { data: vocabData, error: vocabError },
        { data: vocabProgressData, error: vocabProgressError },
      ] = await Promise.all([
        supabase
          .from('lesson_attempts')
          .select('exercise_id, is_correct, created_at:attempted_at')
          .order('attempted_at', { ascending: false })
          .limit(500),
        supabase
          .from('lessons')
          .select('id, title, language_code, category_code')
          .eq('language_code', languageCode)
          .eq('is_published', true),
        supabase
          .from('learning_categories')
          .select('code, name'),
        supabase
          .from('lesson_exercises')
          .select('id, lesson_id, exercise_type, prompt, options, hint, position'),
        supabase
          .from('lesson_progress')
          .select('lesson_id, status'),
        supabase
          .from('vocabulary_items')
          .select('id, term, translation, pronunciation, example_target')
          .eq('language_code', languageCode)
          .eq('is_published', true),
        supabase
          .from('vocabulary_progress')
          .select('vocabulary_item_id, status, review_count'),
      ])

      if (requestId !== loadRequestId.current) return

      if (attemptsError || lessonsError || categoriesError || exercisesError || progressError || vocabError || vocabProgressError) {
        setError('We could not load your review center data. Please refresh and try again.')
        return
      }

      const categoryMap = new Map<string, string>()
      for (const cat of (categoriesData ?? []) as { code: string; name: string }[]) {
        categoryMap.set(cat.code, cat.name)
      }

      const completedLessonIds = new Set<string>()
      for (const prog of (progressData ?? []) as { lesson_id: string; status: string }[]) {
        if (prog.status === 'completed') completedLessonIds.add(prog.lesson_id)
      }

      const lessonMap = new Map<string, { title: string; language_code: string; category_name: string }>()
      for (const lesson of (lessonsData ?? []) as { id: string; title: string; language_code: string; category_code: string }[]) {
        lessonMap.set(lesson.id, {
          title: lesson.title,
          language_code: lesson.language_code,
          category_name: categoryMap.get(lesson.category_code) ?? 'General',
        })
      }

      const metadataByExerciseId: Record<string, ReviewExerciseMetadata> = {}
      for (const ex of (exercisesData ?? []) as {
        id: string
        lesson_id: string
        exercise_type: ReviewExerciseMetadata['exercise_type']
        prompt: string
        options: (string | ReviewMatchingGroup)[] | null
        hint: string | null
        position: number
      }[]) {
        const lessonMeta = lessonMap.get(ex.lesson_id)
        if (!lessonMeta) continue
        metadataByExerciseId[ex.id] = {
          id: ex.id,
          lesson_id: ex.lesson_id,
          exercise_type: ex.exercise_type,
          prompt: ex.prompt,
          options: Array.isArray(ex.options) ? ex.options : [],
          hint: ex.hint,
          position: ex.position,
          lesson_title: lessonMeta.title,
          language_code: lessonMeta.language_code,
          category_name: lessonMeta.category_name,
          lesson_completed: completedLessonIds.has(ex.lesson_id),
        }
      }

      const languageAttempts = ((attemptsData ?? []) as ReviewAttemptRecord[]).filter(
        (attempt) => Boolean(metadataByExerciseId[attempt.exercise_id]),
      )

      const ranked = rankReviewCandidates(languageAttempts, metadataByExerciseId, reviewedInSessionIds)
      setCandidates(ranked)

      const vocabProgressMap = new Map<string, { status: string; review_count: number }>()
      for (const vp of (vocabProgressData ?? []) as { vocabulary_item_id: string; status: string; review_count: number }[]) {
        vocabProgressMap.set(vp.vocabulary_item_id, { status: vp.status, review_count: vp.review_count })
      }

      const mergedVocab: VocabularyReviewItem[] = ((vocabData ?? []) as {
        id: string
        term: string
        translation: string
        pronunciation: string | null
        example_target: string
      }[])
        .filter((item) => vocabProgressMap.has(item.id))
        .map((item) => {
          const vp = vocabProgressMap.get(item.id)!
          return {
            id: item.id,
            word: item.term,
            translation: item.translation,
            pronunciation: item.pronunciation,
            example_sentence: item.example_target,
            status: vp.status,
            review_count: vp.review_count ?? 0,
          }
        })
      setVocabItems(mergedVocab)
    } catch {
      if (requestId === loadRequestId.current) {
        setError('We could not load your review center data. Please refresh and try again.')
      }
    } finally {
      if (requestId === loadRequestId.current) {
        setLoading(false)
      }
    }
  }, [languageCode, reviewedInSessionIds])

  useEffect(() => {
    void loadReviewData()
  }, [loadReviewData])

  useEffect(() => {
    const refresh = () => void loadReviewData()
    window.addEventListener('linguanest:activity-updated', refresh)
    return () => window.removeEventListener('linguanest:activity-updated', refresh)
  }, [loadReviewData])

  // Reset practice session when language changes
  useEffect(() => {
    setPracticeActive(false)
    setPracticeQueue([])
    setPracticeIndex(0)
    setPracticeCompleted(false)
    setSessionOutcomes({})
    setReviewedInSessionIds([])
    setAnswer('')
    setMatchingAnswers({})
    setOrderedWords([])
    setFeedback(null)
    setShowHint(false)
  }, [languageCode])

  useEffect(() => {
    if (!initialExerciseId || loading || practiceActive || autoOpenedExerciseId.current === initialExerciseId) return
    const candidate = candidates.find((item) => item.exerciseId === initialExerciseId)
    if (!candidate) return
    autoOpenedExerciseId.current = initialExerciseId
    startReviewSession([candidate])
  }, [initialExerciseId, loading, practiceActive, candidates])

  const { needsAttention: openCandidates, recovered: recoveredCandidates } = useMemo(
    () => partitionReviewCandidates(candidates),
    [candidates],
  )

  const { learning: learningVocab, known: knownVocab } = useMemo(
    () => partitionVocabularyProgress(vocabItems),
    [vocabItems],
  )

  const sessionSummary = useMemo(
    () => summarizeReviewSession(sessionOutcomes, practiceQueue.length),
    [sessionOutcomes, practiceQueue.length],
  )

  const activeCandidate = practiceQueue[practiceIndex] ?? null
  const activeExercise = activeCandidate?.exercise ?? null

  const stringOptions = useMemo(
    () => (activeExercise?.options ?? []).filter((item): item is string => typeof item === 'string'),
    [activeExercise],
  )

  const matchingLeftItems = useMemo(() => {
    if (!activeExercise || activeExercise.exercise_type !== 'matching') return []
    const group = activeExercise.options.find((item) => isMatchingGroup(item) && item.kind === 'left')
    if (group && isMatchingGroup(group)) return group.items
    return stringOptions.map((item) => item.split('::')[0]).filter(Boolean)
  }, [activeExercise, stringOptions])

  const matchingRightChoices = useMemo(() => {
    if (!activeExercise || activeExercise.exercise_type !== 'matching') return []
    const group = activeExercise.options.find((item) => isMatchingGroup(item) && item.kind === 'right')
    if (group && isMatchingGroup(group)) return group.items
    return stringOptions.map((item) => item.split('::')[1]).filter(Boolean)
  }, [activeExercise, stringOptions])

  function resetQuestionInputs() {
    setAnswer('')
    setMatchingAnswers({})
    setOrderedWords([])
    setFeedback(null)
    setShowHint(false)
  }

  function startReviewSession(items: ReviewCandidate[]) {
    const playable = items.filter((item) => Boolean(item.exercise))
    if (playable.length === 0) return
    setPracticeQueue(playable)
    setPracticeIndex(0)
    setPracticeCompleted(false)
    setPracticeActive(true)
    setSessionOutcomes({})
    resetQuestionInputs()
  }

  async function playPronunciation(textOverride?: string) {
    const text = textOverride ?? activeExercise?.prompt
    if (!text) return
    await speakText(text, languageCode)
  }

  useEffect(() => {
    if (practiceActive && autoplayPronunciation && activeExercise?.exercise_type === 'listening') {
      void speakText(activeExercise.prompt, languageCode)
    }
  }, [practiceActive, autoplayPronunciation, activeExercise?.id, activeExercise?.exercise_type, activeExercise?.prompt, languageCode])

  async function submitReviewAnswer() {
    if (!supabase || !activeExercise || !activeCandidate) return
    const submittedAnswer = activeExercise.exercise_type === 'matching'
      ? JSON.stringify(matchingAnswers)
      : activeExercise.exercise_type === 'sentence_order'
        ? JSON.stringify(orderedWords)
        : answer.trim()

    const hasAnswer = activeExercise.exercise_type === 'matching'
      ? matchingLeftItems.length > 0 && matchingLeftItems.every((left) => Boolean(matchingAnswers[left]))
      : activeExercise.exercise_type === 'sentence_order'
        ? orderedWords.length === stringOptions.length
        : Boolean(answer.trim())

    if (!hasAnswer) return

    setBusy(true)
    setFeedback(null)
    try {
      const { data, error: submitError } = await supabase.rpc('submit_lesson_exercise', {
        p_exercise_id: activeExercise.id,
        p_answer: activeExercise.exercise_type === 'matching'
          ? matchingAnswers
          : activeExercise.exercise_type === 'sentence_order'
            ? orderedWords
            : submittedAnswer,
      })

      if (submitError) {
        showError('We could not check your review answer. Please try again.', 'review-center', 'Review practice')
        return
      }

      const result = (Array.isArray(data) ? data[0] : data) as SubmissionResult
      setFeedback(result)
      showFeedback(result.is_correct ? 'Correct — nice recovery. This answer has been recorded.' : 'Not quite — review the explanation and try again.', result.is_correct)
      setShowHint(false)
      setReviewedInSessionIds((prev) => (prev.includes(activeCandidate.exerciseId) ? prev : [...prev, activeCandidate.exerciseId]))
      setSessionOutcomes((prev) => ({
        ...prev,
        [activeCandidate.exerciseId]: {
          exerciseId: activeCandidate.exerciseId,
          isCorrect: Boolean(result.is_correct),
        },
      }))
      window.dispatchEvent(new Event('linguanest:activity-updated'))
    } catch {
      showError('We could not check your review answer. Please try again.', 'review-center', 'Review practice')
    } finally {
      setBusy(false)
    }
  }

  function goToNextReviewItem() {
    if (practiceIndex < practiceQueue.length - 1) {
      setPracticeIndex((idx) => idx + 1)
      resetQuestionInputs()
    } else {
      setPracticeCompleted(true)
    }
  }

  async function updateVocabularyStatus(item: VocabularyReviewItem, nextStatus: 'learning' | 'known') {
    if (!supabase) return
    setUpdatingVocabId(item.id)
    try {
      const { error: updateError } = await supabase
        .from('vocabulary_progress')
        .update({
          status: nextStatus,
          review_count: item.review_count + 1,
          last_reviewed_at: new Date().toISOString(),
        })
        .eq('vocabulary_item_id', item.id)

      if (updateError) {
        showError('We could not update that vocabulary status.', 'review-center', 'Vocabulary review')
        return
      }

      setVocabItems((prev) =>
        prev.map((v) => (v.id === item.id ? { ...v, status: nextStatus, review_count: v.review_count + 1 } : v)),
      )
      window.dispatchEvent(new Event('linguanest:activity-updated'))
    } finally {
      setUpdatingVocabId(null)
    }
  }

  const repeatedMistakeCount = openCandidates.filter((c) => c.isRepeatedMistake).length
  const singleMissCount = openCandidates.length - repeatedMistakeCount

  return (
    <section id="review-center" className="mt-10 border-2 border-[#1E1B4B] bg-white p-6 shadow-[8px_8px_0_0_#1E1B4B] sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#D4CCF7] pb-6">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Adaptive Review Center</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B] sm:text-3xl">
            Revisit what challenged you
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4C477A]">
            Prioritized from your actual exercise attempts and vocabulary progress. Repeated mistakes appear first.
          </p>
        </div>
        {!practiceActive && openCandidates.some((c) => Boolean(c.exercise)) && (
          <button
            type="button"
            onClick={() => startReviewSession(openCandidates)}
            className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-white shadow-[4px_4px_0_0_#1E1B4B] transition hover:bg-[#6D28D9]"
          >
            Start review practice <ArrowRight size={16} weight="bold" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-6 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-6 text-sm font-semibold text-[#4C477A]">
          Loading your review queue and vocabulary progress…
        </div>
      ) : error ? (
        <div className="mt-6 border-2 border-[#1E1B4B] bg-[#FEF2F2] p-6 text-sm font-semibold text-[#991B1B]">
          {error}
        </div>
      ) : practiceActive ? (
        <div className="mt-6">
          {practiceCompleted ? (
            <div className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-6 shadow-[6px_6px_0_0_#834DFB] sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Review session summary</p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B]">
                Session complete
              </h3>
              <p className="mt-2 text-sm text-[#4C477A]">
                These figures reflect only this review session, separate from your historical attempt totals. Incomplete lessons remain in progress until all lesson exercises are finished.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-4">
                <div className="border-2 border-[#1E1B4B] bg-white p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Reviewed</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">{sessionSummary.reviewedCount}</p>
                </div>
                <div className="border-2 border-[#1E1B4B] bg-white p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Correct</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">{sessionSummary.correctCount}</p>
                </div>
                <div className="border-2 border-[#1E1B4B] bg-[#F0E100] p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Session accuracy</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">
                    {sessionSummary.accuracyPercent === null ? '—' : `${sessionSummary.accuracyPercent}%`}
                  </p>
                </div>
                <div className="border-2 border-[#1E1B4B] bg-white p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">Remaining</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#1E1B4B]">{sessionSummary.remainingCount}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPracticeActive(false)
                    setPracticeCompleted(false)
                  }}
                  className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#6D28D9]"
                >
                  Back to Needs Attention
                </button>
                <button
                  type="button"
                  onClick={() => startReviewSession(candidates)}
                  className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-5 py-3 text-sm font-extrabold uppercase tracking-wider text-[#1E1B4B] transition hover:bg-[#F5F3FF]"
                >
                  <ArrowCounterClockwise size={16} weight="bold" /> Practice again
                </button>
              </div>
            </div>
          ) : activeCandidate && activeExercise ? (
            <div className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D4CCF7] pb-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">
                    Review item {practiceIndex + 1} of {practiceQueue.length} · {activeCandidate.categoryName}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#1E1B4B]">{activeCandidate.lessonTitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`border-2 border-[#1E1B4B] px-3 py-1 text-xs font-extrabold uppercase ${activeCandidate.isRepeatedMistake ? 'bg-[#F0E100] text-[#1E1B4B]' : 'bg-white text-[#1E1B4B]'}`}>
                    {activeCandidate.isRepeatedMistake
                      ? `Repeated mistake (${activeCandidate.incorrectCount} misses)`
                      : 'Single miss (1 miss)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPracticeActive(false)}
                    className="border-2 border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-extrabold uppercase text-[#1E1B4B] hover:bg-[#EDE9FE]"
                  >
                    Exit review
                  </button>
                </div>
              </div>

              <p className="mt-5 text-lg font-bold text-[#1E1B4B]" dir="auto">
                {activeExercise.prompt}
              </p>

              {activeExercise.exercise_type === 'matching' ? (
                <div className="mt-4 space-y-3">
                  <p className="text-xs font-semibold text-[#4C477A]">Match each item on the left with its meaning.</p>
                  {matchingLeftItems.map((left) => (
                    <div key={left} className="grid gap-2 border-2 border-[#1E1B4B] bg-white p-3 text-sm sm:grid-cols-2 sm:items-center">
                      <div className="flex items-center gap-2">
                        <span dir="auto" className="font-bold text-[#1E1B4B]">{left}</span>
                        <button
                          type="button"
                          onClick={() => void playPronunciation(left)}
                          aria-label={`Hear ${left}`}
                          className="border border-[#1E1B4B] p-1.5 text-[#834DFB] hover:bg-[#F5F3FF]"
                        >
                          <SpeakerHigh size={16} />
                        </button>
                      </div>
                      <select
                        value={matchingAnswers[left] ?? ''}
                        disabled={Boolean(feedback?.is_correct) || busy}
                        onChange={(event) =>
                          setMatchingAnswers((current) => ({ ...current, [left]: event.target.value }))
                        }
                        className="border-2 border-[#1E1B4B] bg-white p-2 font-semibold text-[#1E1B4B]"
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
              ) : activeExercise.exercise_type === 'sentence_order' ? (
                <div className="mt-4 space-y-3">
                  <p className="text-xs font-semibold text-[#4C477A]">Select the words in the correct order. Click a selected word to remove it.</p>
                  <div className="flex min-h-12 flex-wrap gap-2 border-2 border-dashed border-[#834DFB] bg-white p-3">
                    {orderedWords.map((word, index) => (
                      <button
                        type="button"
                        key={`${word}-${index}`}
                        onClick={() => setOrderedWords((current) => current.filter((_, i) => i !== index))}
                        disabled={Boolean(feedback?.is_correct) || busy}
                        className="border-2 border-[#1E1B4B] bg-[#F0E100] px-3 py-1.5 text-sm font-bold text-[#1E1B4B]"
                      >
                        {word} ×
                      </button>
                    ))}
                    {orderedWords.length === 0 && (
                      <span className="text-sm text-[#4C477A]">Your sentence will appear here.</span>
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
                            onClick={() => setOrderedWords((current) => (current.length < stringOptions.length ? [...current, word] : current))}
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
                            className="border-l border-[#1E1B4B] p-2 text-[#834DFB] hover:bg-[#F5F3FF]"
                          >
                            <SpeakerHigh size={16} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : stringOptions.length > 0 ? (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {stringOptions.map((option, index) => (
                    <button
                      key={`${option}-${index}`}
                      type="button"
                      onClick={() => setAnswer(option)}
                      aria-pressed={answer === option}
                      disabled={Boolean(feedback?.is_correct) || busy}
                      className={`border-2 px-4 py-3 text-left text-sm font-bold transition ${
                        answer === option
                          ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]'
                          : 'border-[#1E1B4B] bg-white text-[#1E1B4B] hover:bg-[#EDE9FE]'
                      }`}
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
                  className="mt-4 w-full border-2 border-[#1E1B4B] bg-white px-4 py-3 text-sm font-semibold text-[#1E1B4B] outline-none focus:border-[#834DFB]"
                />
              )}

              {activeExercise.exercise_type === 'listening' && (
                <button
                  type="button"
                  onClick={() => void playPronunciation()}
                  className="mt-4 inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-sm font-bold text-[#1E1B4B] hover:bg-[#EDE9FE]"
                >
                  <Play size={16} weight="fill" /> Play pronunciation
                </button>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void submitReviewAnswer()}
                  disabled={
                    !(
                      activeExercise.exercise_type === 'matching'
                        ? matchingLeftItems.length > 0 && matchingLeftItems.every((left) => Boolean(matchingAnswers[left]))
                        : activeExercise.exercise_type === 'sentence_order'
                          ? stringOptions.length > 0 && orderedWords.length === stringOptions.length
                          : Boolean(answer.trim())
                    ) ||
                    busy ||
                    Boolean(feedback?.is_correct)
                  }
                  className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? 'Checking…' : 'Check answer'} <ArrowRight size={16} />
                </button>

                {activeExercise.hint && !feedback?.is_correct && (
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1.5 border-2 border-[#1E1B4B] bg-white px-4 py-2.5 text-xs font-extrabold uppercase text-[#1E1B4B] hover:bg-[#EDE9FE]"
                  >
                    <Lightbulb size={15} /> {showHint ? 'Hide hint' : 'Show hint'}
                  </button>
                )}

                {feedback && (
                  <button
                    type="button"
                    onClick={goToNextReviewItem}
                    className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#1E1B4B] px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white hover:bg-[#312E81]"
                  >
                    {practiceIndex < practiceQueue.length - 1 ? 'Next review item' : 'Finish review session'} <ArrowRight size={16} />
                  </button>
                )}
              </div>

              {showHint && activeExercise.hint && (
                <p className="mt-4 border-2 border-[#1E1B4B] bg-[#F0E100] px-4 py-3 text-sm font-semibold text-[#1E1B4B]">
                  Hint: {activeExercise.hint}
                </p>
              )}

              {feedback && (
                <div className={`mt-4 border-2 border-[#1E1B4B] p-4 ${feedback.is_correct ? 'bg-[#ECFDF5]' : 'bg-[#FEF2F2]'}`}>
                  <p className="flex items-center gap-2 text-sm font-extrabold text-[#1E1B4B]">
                    {feedback.is_correct ? <CheckCircle size={18} weight="fill" className="text-[#059669]" /> : <WarningCircle size={18} weight="fill" className="text-[#DC2626]" />}
                    {feedback.is_correct ? 'Correct — nice recovery!' : 'Not quite — review the explanation below'}
                  </p>
                  {!feedback.is_correct && feedback.expected_answer && (
                    <p className="mt-2 text-sm font-semibold text-[#1E1B4B]">
                      Expected answer: <span className="font-mono">{feedback.expected_answer}</span>
                    </p>
                  )}
                  {feedback.explanation && (
                    <p className="mt-2 text-sm leading-6 text-[#4C477A]">{feedback.explanation}</p>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {/* A. Needs Attention */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Target size={22} weight="bold" className="text-[#834DFB]" />
                <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Needs Attention</h3>
              </div>
              {openCandidates.length > 0 && (
                <p className="font-mono text-xs font-bold text-[#4C477A]">
                  {repeatedMistakeCount} repeated · {singleMissCount} single miss
                </p>
              )}
            </div>

            {openCandidates.length === 0 ? (
              <div className="mt-4 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-5 text-sm text-[#4C477A]">
                No unresolved exercise mistakes for this language. Correctly recovered exercises remain available in your review history below.
              </div>
            ) : (
              <div className="mt-4 divide-y-2 divide-[#1E1B4B] border-2 border-[#1E1B4B] bg-[#F5F3FF]">
                {openCandidates.slice(0, 8).map((item) => (
                  <div key={item.exerciseId} className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`border border-[#1E1B4B] px-2 py-0.5 text-[11px] font-extrabold uppercase ${item.isRepeatedMistake ? 'bg-[#F0E100] text-[#1E1B4B]' : 'bg-white text-[#1E1B4B]'}`}>
                          {item.isRepeatedMistake ? `Repeated mistake · ${item.incorrectCount}×` : 'Single miss · 1×'}
                        </span>
                        <span className="text-xs font-bold text-[#834DFB]">{item.categoryName}</span>
                        <span className="text-xs text-[#4C477A]">· {item.lessonTitle}</span>
                      </div>
                      <p className="mt-2 font-semibold text-[#1E1B4B]" dir="auto">{item.prompt}</p>
                    </div>
                    {item.exercise && (
                      <button
                        type="button"
                        onClick={() => startReviewSession([item])}
                        className="border-2 border-[#1E1B4B] bg-white px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] transition hover:bg-[#834DFB] hover:text-white"
                      >
                        Review item
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {recoveredCandidates.length > 0 && (
            <div className="border-t-2 border-[#D4CCF7] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle size={22} weight="bold" className="text-[#15803D]" />
                  <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Recovered · Review history</h3>
                </div>
                <p className="font-mono text-xs font-bold text-[#4C477A]">{recoveredCandidates.length} corrected</p>
              </div>
              <p className="mt-2 text-sm text-[#4C477A]">These exercises were answered correctly after an earlier mistake, so they are no longer counted as needing attention. You can practise them again at any time.</p>
              <div className="mt-4 divide-y-2 divide-[#D4CCF7] border-2 border-[#D4CCF7] bg-white">
                {recoveredCandidates.slice(0, 8).map((item) => (
                  <div key={item.exerciseId} className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <span className="border border-[#15803D] bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-extrabold uppercase text-[#166534]">Recovered</span>
                      <p className="mt-2 font-semibold text-[#1E1B4B]" dir="auto">{item.prompt}</p>
                      <p className="mt-1 text-xs text-[#4C477A]">{item.categoryName} · {item.lessonTitle}</p>
                    </div>
                    {item.exercise && (
                      <button type="button" onClick={() => startReviewSession([item])} className="border-2 border-[#1E1B4B] bg-white px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] transition hover:bg-[#834DFB] hover:text-white">
                        Practise again
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* B. Vocabulary Review */}
          <div className="border-t-2 border-[#D4CCF7] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BookOpenText size={22} weight="bold" className="text-[#834DFB]" />
                <h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Vocabulary Review</h3>
              </div>
              <p className="font-mono text-xs font-bold text-[#4C477A]">
                {learningVocab.length} learning · {knownVocab.length} known
              </p>
            </div>

            {vocabItems.length === 0 ? (
              <div className="mt-4 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-5 text-sm text-[#4C477A]">
                No vocabulary progress recorded for this language yet. Mark words in the Vocabulary section to review them here.
              </div>
            ) : (
              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                <div className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">
                    Currently learning ({learningVocab.length})
                  </p>
                  {learningVocab.length === 0 ? (
                    <p className="mt-3 text-sm text-[#4C477A]">All tracked words are marked as known.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {learningVocab.slice(0, 6).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 border-2 border-[#1E1B4B] bg-white p-3">
                          <div className="min-w-0">
                            <p className="font-bold text-[#1E1B4B]" dir="auto">{item.word}</p>
                            <p className="text-xs text-[#4C477A]">{item.translation}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void speakText(item.word, languageCode)}
                              aria-label={`Hear ${item.word}`}
                              className="border border-[#1E1B4B] p-1.5 text-[#834DFB] hover:bg-[#F5F3FF]"
                            >
                              <SpeakerHigh size={15} />
                            </button>
                            <button
                              type="button"
                              disabled={updatingVocabId === item.id}
                              onClick={() => void updateVocabularyStatus(item, 'known')}
                              className="border-2 border-[#1E1B4B] bg-[#F0E100] px-2.5 py-1 text-xs font-extrabold text-[#1E1B4B] disabled:opacity-50"
                            >
                              Mark known
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-2 border-[#1E1B4B] bg-white p-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#4C477A]">
                    Marked as known ({knownVocab.length})
                  </p>
                  {knownVocab.length === 0 ? (
                    <p className="mt-3 text-sm text-[#4C477A]">No words marked as known yet.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {knownVocab.slice(0, 6).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 border border-[#D4CCF7] bg-[#F9F8FF] p-3">
                          <div className="min-w-0">
                            <p className="font-bold text-[#1E1B4B]" dir="auto">{item.word}</p>
                            <p className="text-xs text-[#4C477A]">{item.translation}</p>
                          </div>
                          <button
                            type="button"
                            disabled={updatingVocabId === item.id}
                            onClick={() => void updateVocabularyStatus(item, 'learning')}
                            className="border border-[#1E1B4B] bg-white px-2.5 py-1 text-xs font-bold text-[#1E1B4B] hover:bg-[#F5F3FF] disabled:opacity-50"
                          >
                            Revisit
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
