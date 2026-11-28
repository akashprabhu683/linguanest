import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowsClockwise, BookOpenText, FloppyDisk, Plus, Trash } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'
import { AdminVocabulary } from './AdminVocabulary'

type Language = { code: string; name: string; native_name: string }
type Category = { code: string; name: string }
type Exercise = {
  id?: string
  exercise_type: 'multiple_choice' | 'fill_blank' | 'listening' | 'matching' | 'sentence_order'
  prompt: string
  options: string[]
  position: number
  hint: string
  expected_answer: string
  explanation: string
}
type Lesson = {
  id?: string
  language_code: string
  category_code: string
  slug: string
  level: 'beginner' | 'elementary' | 'intermediate' | 'advanced'
  title: string
  summary: string
  estimated_minutes: number
  sort_order: number
  is_published: boolean
  content: Record<string, unknown>
  exercises: Exercise[]
}

const blankLesson = (): Lesson => ({
  language_code: 'fr',
  category_code: 'vocabulary',
  slug: '',
  level: 'beginner',
  title: '',
  summary: '',
  estimated_minutes: 5,
  sort_order: 1,
  is_published: false,
  content: { sections: [{ heading: 'Lesson introduction', body: '', examples: [] }] },
  exercises: [{
    exercise_type: 'multiple_choice',
    prompt: '',
    options: ['', '', '', ''],
    position: 1,
    hint: '',
    expected_answer: '',
    explanation: '',
  }],
})

function errorMessage(error: unknown): string {
  const message = (error as { message?: string })?.message ?? ''
  if (/administrator access required|42501/i.test(message)) return 'Your admin access has expired. Sign out and sign in again.'
  if (/duplicate key|unique constraint/i.test(message)) return 'Another lesson already uses this language and slug, or this language and category order. Change the slug or lesson order.'
  if (/cannot be removed/i.test(message)) return 'This activity is already used by a learner, so it cannot be removed.'
  if (/each exercise needs/i.test(message)) return 'Add a question and its correct answer to every exercise.'
  if (/multiple-choice and listening exercises/i.test(message)) return 'Add at least two answer choices and make sure the correct answer is one of them.'
  if (/at least one exercise/i.test(message)) return 'Add at least one exercise before publishing this lesson.'
  if (/too long/i.test(message)) return 'Some text is too long. Shorten it and try again.'
  if (/failed to fetch|network/i.test(message)) return 'Could not connect. Check your internet connection and retry.'
  return 'We could not save this lesson. Check the details and try again.'
}

export function AdminDashboard() {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [languages, setLanguages] = useState<Language[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [draft, setDraft] = useState<Lesson | null>(null)
  const [filterLanguage, setFilterLanguage] = useState('all')
  const [filterLevel, setFilterLevel] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { showError } = useToast()
  const [message, setMessage] = useState('')
  const [contentText, setContentText] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [activeSection, setActiveSection] = useState<'lessons' | 'vocabulary'>('lessons')

  async function loadContent() {
    if (!supabase) return
    setLoading(true)

    const [contentResult, languageResult, categoryResult] = await Promise.all([
      supabase.rpc('admin_list_learning_content'),
      supabase.from('languages').select('code,name,native_name').order('sort_order'),
      supabase.from('learning_categories').select('code,name').order('sort_order'),
    ])
    if (contentResult.error) showError('We could not load your lessons. Refresh and try again.', 'lesson-list', 'Lessons list')
    else setLessons((contentResult.data ?? []) as Lesson[])
    if (languageResult.error) showError('We could not load the language list. Refresh and try again.')
    else setLanguages(languageResult.data ?? [])
    if (categoryResult.error) showError('We could not load the lesson categories. Refresh and try again.')
    else setCategories(categoryResult.data ?? [])
    setLoading(false)
  }

  useEffect(() => { void loadContent() }, [])

  const visibleLessons = useMemo(() => lessons.filter((lesson) =>
    (filterLanguage === 'all' || lesson.language_code === filterLanguage)
    && (filterLevel === 'all' || lesson.level === filterLevel),
  ), [lessons, filterLanguage, filterLevel])

  function nextLessonOrder(languageCode: string, categoryCode: string, excludeId?: string) {
    const used = new Set(lessons
      .filter((lesson) => lesson.id !== excludeId && lesson.language_code === languageCode && lesson.category_code === categoryCode)
      .map((lesson) => lesson.sort_order))
    let order = 1
    while (used.has(order)) order += 1
    return order
  }

  function updateDraft<K extends keyof Lesson>(key: K, value: Lesson[K]) {
    setDraft((current) => current ? { ...current, [key]: value } : current)
    setFieldErrors((current) => { const next = { ...current }; delete next[key]; return next })
  }

  function fieldError(_key: string) { return null }

  function updateExercise(index: number, patch: Partial<Exercise>) {
    setDraft((current) => current ? {
      ...current,
      exercises: current.exercises.map((exercise, i) => i === index ? { ...exercise, ...patch } : exercise),
    } : current)
    setFieldErrors((current) => { const next = { ...current }; delete next.exercises; return next })
  }

  async function saveLesson() {
    if (!supabase || !draft) return
    setSaving(true)
    setMessage('')
    setFieldErrors({})
    try {
      let parsedContent: Record<string, unknown>
      try { parsedContent = JSON.parse(contentText) as Record<string, unknown> } catch { setFieldErrors({ content: 'invalid' }); showError('The lesson content format needs fixing. Check the lesson content box.', 'lesson-content', 'Lesson content'); setSaving(false); return }
      if (!parsedContent || Array.isArray(parsedContent) || typeof parsedContent !== 'object') { setFieldErrors({ content: 'invalid' }); showError('Enter lesson content in the correct format.', 'lesson-content', 'Lesson content'); setSaving(false); return }
      const validationErrors: Record<string, string> = {}
      for (const [index, exercise] of draft.exercises.entries()) {
        if (exercise.exercise_type === 'matching' || exercise.exercise_type === 'sentence_order') {
          let structuredAnswer: unknown
          try {
            structuredAnswer = JSON.parse(exercise.expected_answer)
          } catch {
            validationErrors.exercises = `Exercise ${index + 1}: enter the correct answer as valid JSON.`
            break
          }
          if (exercise.exercise_type === 'matching') {
            const pairs = exercise.options.map((line) => {
              const separator = line.indexOf('::')
              return separator < 0 ? null : [line.slice(0, separator).trim(), line.slice(separator + 2).trim()]
            })
            const validPairs = pairs.every((pair) => pair && pair[0] && pair[1])
            const answer = structuredAnswer as Record<string, unknown>
            if (!validPairs || !answer || Array.isArray(answer) || typeof answer !== 'object'
              || Object.keys(answer).length !== pairs.length
              || pairs.some((pair) => !pair || answer[pair[0]] !== pair[1])) {
              validationErrors.exercises = `Exercise ${index + 1}: add valid “item :: meaning” pairs and a JSON object containing the same pairs.`
              break
            }
          } else {
            const answer = structuredAnswer
            const sameTokens = Array.isArray(answer)
              && answer.length === exercise.options.length
              && [...answer].sort().every((token, tokenIndex) => token === [...exercise.options].sort()[tokenIndex])
            if (!sameTokens || exercise.options.some((token) => !token.trim())) {
              validationErrors.exercises = `Exercise ${index + 1}: the correct JSON array must contain every sentence token exactly once.`
              break
            }
          }
        }
      }
      const otherLessons = lessons.filter((lesson) => lesson.id !== draft.id)
      const orderConflict = otherLessons.find((lesson) =>
        lesson.language_code === draft.language_code
        && lesson.category_code === draft.category_code
        && lesson.sort_order === draft.sort_order,
      )
      if (orderConflict) {
        validationErrors.sort_order = `Order ${draft.sort_order} is already used by “${orderConflict.title}”. Choose ${nextLessonOrder(draft.language_code, draft.category_code, draft.id)} or another available order.`
      }
      const normalizedSlug = draft.slug.trim().toLowerCase()
      const slugConflict = otherLessons.find((lesson) =>
        lesson.language_code === draft.language_code && lesson.slug.toLowerCase() === normalizedSlug,
      )
      if (slugConflict) {
        validationErrors.slug = `This slug is already used by “${slugConflict.title}” in this language. Enter a different slug.`
      }
      if (!normalizedSlug) validationErrors.slug = 'Enter a URL slug using lowercase letters, numbers, and hyphens.'
      if (!draft.title.trim()) validationErrors.title = 'Enter a lesson title.'
      if (!draft.summary.trim()) validationErrors.summary = 'Enter a short lesson summary.'
      if (Object.keys(validationErrors).length) {
        setFieldErrors(validationErrors)
        const first = Object.keys(validationErrors)[0]
        const targets: Record<string, [string, string]> = {
          title: ['lesson-title', 'Lesson title'],
          summary: ['lesson-summary', 'Short summary'],
          slug: ['lesson-slug', 'URL slug'],
          sort_order: ['lesson-order', 'Lesson order'],
          exercises: ['lesson-exercises', 'Exercises and answer keys'],
        }
        const [targetId, targetLabel] = targets[first] ?? ['lesson-title', 'Lesson details']
        showError(validationErrors[first], targetId, targetLabel)
        setSaving(false)
        return
      }
      const payload = {
        ...draft,
        content: parsedContent,
        exercises: draft.exercises.map((exercise, index) => ({
          ...exercise,
          position: index + 1,
          options: exercise.options.filter((option) => option.trim()),
        })),
      }
      const { error: saveError } = await supabase.rpc('admin_save_learning_content', { p_payload: payload })
      if (saveError) throw saveError
      setMessage(draft.is_published ? 'Lesson saved and published.' : 'Lesson saved as a draft.')
      setDraft(null)
      await loadContent()
    } catch (cause) {
      const rawMessage = (cause as { message?: string })?.message ?? ''
      if (/lessons_language_code_category_code_sort_order_key/i.test(rawMessage)) {
        setFieldErrors({ sort_order: 'invalid' }); showError('Another lesson already uses this order. Choose a different lesson order.', 'lesson-order', 'Lesson order')
      } else if (/lessons_language_code_slug_key/i.test(rawMessage)) {
        setFieldErrors({ slug: 'invalid' }); showError('Another lesson already uses this URL name. Choose a different one.', 'lesson-slug', 'URL slug')
      } else if (/duplicate key|unique constraint/i.test(rawMessage)) {
        showError('Another lesson already uses one of these details. Check the URL slug and lesson order.', 'lesson-slug', 'URL slug')
      } else if (/each exercise needs|multiple-choice and listening exercises|at least one exercise/i.test(rawMessage)) {
        setFieldErrors({ exercises: 'invalid' }); showError(errorMessage(cause), 'lesson-exercises', 'Exercises and answer keys')
      } else if (/complete the lesson details/i.test(rawMessage)) {
        setFieldErrors({ title: 'invalid', summary: 'invalid', slug: 'invalid' }); showError('Add a lesson title, a short summary, and a URL name before saving.', 'lesson-title', 'Lesson title')
      } else {
        showError(errorMessage(cause), 'lesson-exercises', 'Lesson details')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mt-8 space-y-6">
      <div className="rounded-3xl bg-[#143f43] p-7 text-white sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b6ded0]">Administrator workspace</p><h1 className="mt-2 text-3xl font-bold">Content management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#d5e9df]">Create and maintain lessons for all nine learning languages. Private answer keys are managed securely by the database.</p></div>
          <BookOpenText size={34} className="text-[#c6ebdc]" />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <span className="rounded-full bg-white/10 px-4 py-2 text-sm">{lessons.length} lessons</span>
          <span className="rounded-full bg-white/10 px-4 py-2 text-sm">{lessons.filter((lesson) => lesson.is_published).length} published</span>
          {activeSection === 'lessons' && <button onClick={() => { const next = blankLesson(); next.sort_order = nextLessonOrder(next.language_code, next.category_code); setDraft(next); setContentText(JSON.stringify(next.content, null, 2)); setFieldErrors({}); setMessage('') }} className="inline-flex items-center gap-2 rounded-full bg-[#d4eee2] px-4 py-2 text-sm font-bold text-[#143f43] hover:bg-white"><Plus size={17} /> New lesson</button>}
        </div>
      </div>

      
      <div className="flex gap-2 rounded-2xl border border-[#e5ebe4] bg-white p-2"><button onClick={() => setActiveSection('lessons')} className={`rounded-xl px-4 py-2 text-sm font-semibold ${activeSection === 'lessons' ? 'bg-[#143f43] text-white' : 'text-[#526a65] hover:bg-[#f2f5ef]'}`}>Lessons</button><button onClick={() => setActiveSection('vocabulary')} className={`rounded-xl px-4 py-2 text-sm font-semibold ${activeSection === 'vocabulary' ? 'bg-[#143f43] text-white' : 'text-[#526a65] hover:bg-[#f2f5ef]'}`}>Vocabulary</button></div>
      <div className={activeSection === 'lessons' ? 'space-y-6' : 'hidden'}>
      {message && <p role="status" className="rounded-xl bg-[#eaf5ed] px-4 py-3 text-sm text-[#28645c]">{message}</p>}

      {draft ? (
        <div className="space-y-6 rounded-3xl border border-[#e5ebe4] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#398078]">{draft.id ? 'Edit lesson' : 'Create lesson'}</p><h2 className="mt-1 text-2xl font-bold">{draft.title || 'New lesson'}</h2></div>
            <button onClick={() => setDraft(null)} className="inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] px-4 py-2 text-sm font-semibold"><ArrowLeft size={16} /> Back to lessons</button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold">Language<select value={draft.language_code} onChange={(e) => { updateDraft('language_code', e.target.value); updateDraft('sort_order', nextLessonOrder(e.target.value, draft.category_code, draft.id)) }} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{languages.map((item) => <option key={item.code} value={item.code}>{item.name} · {item.native_name}</option>)}</select></label>
            <label className="text-sm font-semibold">Category<select value={draft.category_code} onChange={(e) => { updateDraft('category_code', e.target.value); updateDraft('sort_order', nextLessonOrder(draft.language_code, e.target.value, draft.id)) }} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{categories.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
            <label className="text-sm font-semibold">Level<select value={draft.level} onChange={(e) => updateDraft('level', e.target.value as Lesson['level'])} className="mt-2 w-full rounded-xl border border-[#dce3dc] bg-white p-3">{['beginner','elementary','intermediate','advanced'].map((level) => <option key={level}>{level}</option>)}</select></label>
            <label className="text-sm font-semibold sm:col-span-2">Lesson title<input id="lesson-title" value={draft.title} onChange={(e) => updateDraft('title', e.target.value)} maxLength={160} aria-invalid={!!fieldErrors.title} className={`mt-2 w-full rounded-xl border p-3 ${fieldErrors.title ? 'border-red-500' : 'border-[#dce3dc]'}`} />{fieldError('title')}</label>
            <label className="text-sm font-semibold">URL slug<input id="lesson-slug" value={draft.slug} onChange={(e) => updateDraft('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} maxLength={120} placeholder="greetings-and-goodbyes" aria-invalid={!!fieldErrors.slug} className={`mt-2 w-full rounded-xl border p-3 ${fieldErrors.slug ? 'border-red-500' : 'border-[#dce3dc]'}`} />{fieldError('slug')}</label>
            <label className="text-sm font-semibold sm:col-span-2">Short summary<input id="lesson-summary" value={draft.summary} onChange={(e) => updateDraft('summary', e.target.value)} maxLength={600} aria-invalid={!!fieldErrors.summary} className={`mt-2 w-full rounded-xl border p-3 ${fieldErrors.summary ? 'border-red-500' : 'border-[#dce3dc]'}`} />{fieldError('summary')}</label>
            <label className="text-sm font-semibold">Estimated minutes<input type="number" min={1} max={180} value={draft.estimated_minutes} onChange={(e) => updateDraft('estimated_minutes', Number(e.target.value))} className="mt-2 w-full rounded-xl border border-[#dce3dc] p-3" /></label>
            <label className="text-sm font-semibold">Lesson order<input id="lesson-order" type="number" min={1} max={32767} value={draft.sort_order} onChange={(e) => updateDraft('sort_order', Number(e.target.value))} aria-invalid={!!fieldErrors.sort_order} className={`mt-2 w-full rounded-xl border p-3 ${fieldErrors.sort_order ? 'border-red-500' : 'border-[#dce3dc]'}`} />{fieldError('sort_order')}</label>
          </div>

          <label className="block text-sm font-semibold">Lesson teaching content (JSON)
            <textarea id="lesson-content" rows={10} value={contentText} onChange={(e) => { setContentText(e.target.value); setFieldErrors((current) => { const next = { ...current }; delete next.content; return next }) }} aria-invalid={!!fieldErrors.content} className={`mt-2 w-full rounded-xl border p-3 font-mono text-xs ${fieldErrors.content ? 'border-red-500' : 'border-[#dce3dc]'}`} spellCheck={false} />{fieldError('content')}
            <span className="mt-1 block text-xs font-normal text-[#75817f]">Use a sections array. Each section supports heading, body, and optional examples with target and translation.</span>
          </label>

          <div id="lesson-exercises" tabIndex={-1} className="space-y-4">
            {fieldError('exercises')}
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl font-bold">Exercises and answer keys</h3><p className="text-sm text-[#75817f]">Expected answers and explanations are sent only to the protected database function.</p></div><button onClick={() => updateDraft('exercises', [...draft.exercises, { exercise_type: 'multiple_choice', prompt: '', options: ['', '', '', ''], position: draft.exercises.length + 1, hint: '', expected_answer: '', explanation: '' }])} className="inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] px-4 py-2 text-sm font-semibold"><Plus size={16} /> Add exercise</button></div>
            {draft.exercises.map((exercise, index) => (
              <article key={exercise.id ?? index} className="space-y-3 rounded-2xl border border-[#e5ebe4] bg-[#fbfcf9] p-4">
                <div className="flex items-center justify-between"><h4 className="font-bold">Exercise {index + 1}</h4><button onClick={() => updateDraft('exercises', draft.exercises.filter((_, i) => i !== index))} aria-label={`Remove exercise ${index + 1}`} className="rounded-full p-2 text-red-600 hover:bg-red-50"><Trash size={17} /></button></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Activity type<select value={exercise.exercise_type} onChange={(e) => updateExercise(index, { exercise_type: e.target.value as Exercise['exercise_type'] })} className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white p-2">{['multiple_choice','fill_blank','listening','matching','sentence_order'].map((type) => <option key={type} value={type}>{({ multiple_choice: 'Multiple choice', fill_blank: 'Fill in the blank', listening: 'Listening', matching: 'Matching pairs', sentence_order: 'Sentence arrangement' } as Record<string, string>)[type]}</option>)}</select></label>
                  <label className="text-sm font-semibold">{exercise.exercise_type === 'matching' ? 'Correct answer (JSON object)' : exercise.exercise_type === 'sentence_order' ? 'Correct answer (JSON array)' : 'Correct answer'}<input value={exercise.expected_answer} onChange={(e) => updateExercise(index, { expected_answer: e.target.value })} placeholder={exercise.exercise_type === 'matching' ? '{"bonjour":"hello","merci":"thank you"}' : exercise.exercise_type === 'sentence_order' ? '["Je","m’appelle","Lina","."]' : 'Enter the expected answer'} className="mt-1 w-full rounded-lg border border-[#dce3dc] p-2 font-mono text-xs" /></label>
                </div>
                <label className="block text-sm font-semibold">Question prompt<textarea rows={2} value={exercise.prompt} onChange={(e) => updateExercise(index, { prompt: e.target.value })} className="mt-1 w-full rounded-lg border border-[#dce3dc] p-2" /></label>
                <label className="block text-sm font-semibold">{exercise.exercise_type === 'matching' ? 'Matching pairs (one pair per line: item :: meaning)' : exercise.exercise_type === 'sentence_order' ? 'Sentence words / punctuation (one token per line, in mixed order)' : 'Answer options (one per line)'}<textarea rows={4} value={exercise.options.join('\n')} onChange={(e) => updateExercise(index, { options: e.target.value.split('\n') })} className="mt-1 w-full rounded-lg border border-[#dce3dc] p-2" /><span className="mt-1 block text-xs font-normal text-[#75817f]">{exercise.exercise_type === 'matching' ? 'Example: bonjour :: hello. The correct answer must be a JSON object mapping each item to its meaning.' : exercise.exercise_type === 'sentence_order' ? 'Enter all tokens, including punctuation. The correct answer must be a JSON array in the intended sentence order.' : 'For multiple choice and listening, include the correct answer among the options. Fill-in-the-blank does not require options.'}</span></label>
                <label className="block text-sm font-semibold">Hint<input value={exercise.hint} onChange={(e) => updateExercise(index, { hint: e.target.value })} className="mt-1 w-full rounded-lg border border-[#dce3dc] p-2" /></label>
                <label className="block text-sm font-semibold">Answer explanation<textarea rows={2} value={exercise.explanation} onChange={(e) => updateExercise(index, { explanation: e.target.value })} className="mt-1 w-full rounded-lg border border-[#dce3dc] p-2" /></label>
              </article>
            ))}
            {draft.exercises.length === 0 && <p className="rounded-xl bg-[#f7f8f5] p-4 text-sm text-[#75817f]">Add at least one exercise before publishing this lesson.</p>}
          </div>

          <label className="flex items-center gap-3 rounded-xl bg-[#f7f8f5] p-4 text-sm font-semibold"><input type="checkbox" checked={draft.is_published} onChange={(e) => updateDraft('is_published', e.target.checked)} className="size-4 accent-[#28645c]" /> Publish this lesson for learners</label>
          <div className="flex flex-wrap gap-3"><button disabled={saving} onClick={() => void saveLesson()} className="inline-flex items-center gap-2 rounded-full bg-[#143f43] px-6 py-3 font-bold text-white disabled:opacity-50"><FloppyDisk size={17} /> {saving ? 'Saving…' : 'Save lesson'}</button><button disabled={saving} onClick={() => setDraft(null)} className="rounded-full border border-[#d7dfd9] px-6 py-3 font-semibold">Cancel</button></div>
        </div>
      ) : (
        <div id="lesson-list" tabIndex={-1} className="rounded-3xl border border-[#e5ebe4] bg-white p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Lessons</h2><p className="text-sm text-[#75817f]">Select a lesson to edit its content and exercises.</p></div><button onClick={() => void loadContent()} className="inline-flex items-center gap-2 rounded-full border border-[#d7dfd9] px-4 py-2 text-sm font-semibold"><ArrowsClockwise size={16} /> Refresh</button></div>
          <div className="mb-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Filter by language<select value={filterLanguage} onChange={(e) => setFilterLanguage(e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3"><option value="all">All languages</option>{languages.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label><label className="text-sm font-semibold">Filter by level<select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="mt-1 w-full rounded-xl border border-[#dce3dc] bg-white p-3"><option value="all">All levels</option>{['beginner','elementary','intermediate','advanced'].map((level) => <option key={level}>{level}</option>)}</select></label></div>
          {loading ? <p className="py-8 text-center text-sm text-[#75817f]">Loading content…</p> : visibleLessons.length === 0 ? <p className="py-8 text-center text-sm text-[#75817f]">No lessons match these filters.</p> : <div className="divide-y divide-[#edf0eb]">{visibleLessons.map((lesson) => <button key={lesson.id} onClick={() => { const next = structuredClone(lesson); setDraft(next); setContentText(JSON.stringify(next.content, null, 2)); setFieldErrors({}); setMessage('') }} className="flex w-full flex-wrap items-center justify-between gap-3 py-4 text-left hover:bg-[#fbfcf9]"><span><span className="block font-semibold">{lesson.title}</span><span className="mt-1 block text-xs text-[#75817f]">{languages.find((item) => item.code === lesson.language_code)?.name ?? lesson.language_code} · {lesson.level} · {lesson.exercises?.length ?? 0} exercises</span></span><span className={`rounded-full px-3 py-1 text-xs font-semibold ${lesson.is_published ? 'bg-[#eaf5ed] text-[#28645c]' : 'bg-[#f2f5ef] text-[#74847d]'}`}>{lesson.is_published ? 'Published' : 'Draft'} · Edit</span></button>)}</div>}
        </div>
      )}
      </div>
      {activeSection === 'vocabulary' && <AdminVocabulary />}
    </section>
  )
}
