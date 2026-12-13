import { CustomSelect } from './CustomSelect'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftIcon as ArrowLeft, ArrowsClockwiseIcon as ArrowsClockwise, BookOpenTextIcon as BookOpenText, FloppyDiskIcon as FloppyDisk, PlusIcon as Plus, TrashIcon as Trash } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { useToast } from './ToastProvider'
import { AdminVocabulary } from './AdminVocabulary'
import { CurriculumQualityDashboard } from './CurriculumQualityDashboard'
import { AdminTeachingContentEditor } from './AdminTeachingContentEditor'
import { LessonPreview } from './LessonPreview'
import type { TeachingSection } from './LessonContentRenderer'
import { auditLessonQuality } from '../lib/curriculumQuality'
import type { LessonAuditResult } from '../lib/curriculumQuality'
import { validateLessonContentStructure } from '../lib/lessonContentValidation'
import { AdminLessonIssueReports } from './AdminLessonIssueReports'
import { AdminWorkspaceOverview } from './AdminWorkspaceOverview'
import { AdminLanguageCatalogue } from './AdminLanguageCatalogue'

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
  language_code: 'en',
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
  const [showLessonPreview, setShowLessonPreview] = useState(false)
  const [auditBaseline, setAuditBaseline] = useState<LessonAuditResult | null>(null)
  const [lastAuditComparison, setLastAuditComparison] = useState<{ before: LessonAuditResult; after: LessonAuditResult } | null>(null)
  const [filterLanguage, setFilterLanguage] = useState('all')
  const [filterLevel, setFilterLevel] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { showError } = useToast()
  const [message, setMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [activeSection, setActiveSection] = useState<'overview' | 'lessons' | 'vocabulary' | 'issues' | 'languages'>('overview')

  async function loadContent(): Promise<Lesson[]> {
    if (!supabase) return []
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
    return (contentResult.data ?? []) as Lesson[]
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

  async function deleteLesson(lesson: Lesson) {
    if (!supabase || !lesson.id) return
    const confirmed = window.confirm(
      `Delete “${lesson.title}”? This is allowed only when the lesson has no learner progress, exercise attempts, or curriculum-module assignment. Lessons with history must be unpublished instead.`,
    )
    if (!confirmed) return

    const { error } = await supabase.rpc('admin_delete_learning_lesson', {
      p_lesson_id: lesson.id,
    })
    if (error) {
      const message = error.message ?? ''
      if (/learner history/i.test(message)) {
        showError('Learners have used this lesson. Unpublish it instead so their progress and attempts remain intact.', 'lesson-delete', 'Lesson deletion')
      } else if (/curriculum module/i.test(message)) {
        showError('This lesson is assigned to a curriculum module. Reassign or unlink it before deletion.', 'lesson-delete', 'Lesson deletion')
      } else if (/administrator access required|42501/i.test(message)) {
        showError('Your admin access has expired. Sign out and sign in again.', 'lesson-delete', 'Lesson deletion')
      } else {
        showError('We could not delete this lesson. Refresh the list and try again.', 'lesson-delete', 'Lesson deletion')
      }
      return
    }

    setLessons((current) => current.filter((item) => item.id !== lesson.id))
    setMessage('Unused lesson deleted.')
  }

  async function saveLesson() {
    if (!supabase || !draft) return
    setSaving(true)
    setMessage('')
    setFieldErrors({})
    try {
      const originalLesson = draft.id ? lessons.find((lesson) => lesson.id === draft.id) : null
      if (originalLesson && originalLesson.language_code !== draft.language_code) {
        const { data: curriculumLinks, error: curriculumLinkError } = await supabase
          .from('curriculum_module_lessons')
          .select('module_id')
          .eq('lesson_id', draft.id)
          .limit(1)
        if (curriculumLinkError) throw curriculumLinkError
        if (curriculumLinks?.length) {
          setFieldErrors({ language_code: 'linked' })
          showError(
            'This lesson belongs to a curriculum module. Remove or reassign its module link before changing the lesson language.',
            'lesson-language',
            'Lesson language',
          )
          return
        }
      }

      const parsedContent = draft.content
      const sections = parsedContent.sections
      if (!Array.isArray(sections) || sections.some((section) => !section || typeof section !== 'object' || typeof (section as { heading?: unknown }).heading !== 'string' || !(section as { heading: string }).heading.trim())) {
        setFieldErrors({ content: 'invalid' }); showError('Every teaching block needs a heading.', 'lesson-content', 'Lesson content'); setSaving(false); return
      }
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
      const refreshedLessons = await loadContent()
      if (auditBaseline && draft.id) {
        const updatedLesson = refreshedLessons.find((lesson) => lesson.id === draft.id)
        if (updatedLesson) setLastAuditComparison({ before: auditBaseline, after: auditLessonQuality(updatedLesson) })
      }
      setAuditBaseline(null)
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
    <section className="mt-4 space-y-6">
      <div className="border-2 border-[#1E1B4B] bg-[#1E1B4B] p-7 text-white shadow-[8px_8px_0_0_#834DFB] sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Administrator workspace</p><h1 className="font-display mt-2 text-3xl font-semibold text-white">Content management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#D4CCF7]">Create and maintain lessons for all ten learning languages. Private answer keys are managed securely by the database.</p></div>
          <BookOpenText size={34} className="text-[#F0E100]" />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <span className="border border-white/25 bg-white/10 px-4 py-2 font-mono text-sm font-bold">{lessons.length} lessons</span>
          <span className="border border-[#1E1B4B] bg-[#F0E100] px-4 py-2 font-mono text-sm font-extrabold text-[#1E1B4B]">{lessons.filter((lesson) => lesson.is_published).length} published</span>
          {activeSection === 'lessons' && <button onClick={() => { const next = blankLesson(); next.sort_order = nextLessonOrder(next.language_code, next.category_code); setDraft(next); setShowLessonPreview(false); setFieldErrors({}); setMessage('') }} className="ln-primary-action inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold uppercase tracking-wider"><Plus size={17} /> New lesson</button>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-2 border-[#1E1B4B] bg-white p-2">
<button onClick={() => setActiveSection('overview')} aria-pressed={activeSection === 'overview'} className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider">Overview</button>
<button onClick={() => setActiveSection('lessons')} aria-pressed={activeSection === 'lessons'} className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider">Lessons</button>
<button onClick={() => setActiveSection('vocabulary')} aria-pressed={activeSection === 'vocabulary'} className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider">Vocabulary</button>
<button onClick={() => setActiveSection('issues')} aria-pressed={activeSection === 'issues'} className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider">Issue reports</button>
<button onClick={() => setActiveSection('languages')} aria-pressed={activeSection === 'languages'} className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider">Languages</button>
</div>
      {activeSection === 'overview' && <AdminWorkspaceOverview />}
      {activeSection === 'languages' && <AdminLanguageCatalogue />}
      <div className={activeSection === 'lessons' ? 'space-y-6' : 'hidden'}>
      {message && <p role="status" className="border-2 border-[#834DFB] bg-[#EDE9FE] px-4 py-3 text-sm font-bold text-[#1E1B4B]">{message}</p>}

      {draft ? (
        <div className="space-y-6 border-2 border-[#1E1B4B] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4CCF7] pb-4">
            <div><p className="text-xs font-extrabold uppercase tracking-wider text-[#834DFB]">{draft.id ? 'Edit lesson' : 'Create lesson'}</p><h2 className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">{draft.title || 'New lesson'}</h2></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setShowLessonPreview((value) => !value)} className="border-2 border-[#834DFB] bg-[#F5F3FF] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">{showLessonPreview ? "Hide preview" : "Preview lesson"}</button><button onClick={() => setDraft(null)} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]"><ArrowLeft size={16} /> Back to lessons</button></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label id="lesson-language" className="text-sm font-bold text-[#1E1B4B]">Language<div className="mt-2"><CustomSelect value={draft.language_code} onChange={(value) => { updateDraft('language_code', value); updateDraft('sort_order', nextLessonOrder(value, draft.category_code, draft.id)) }} options={languages.map(item => ({ value: item.code, label: item.name + ' · ' + item.native_name }))} /></div>{fieldErrors.language_code && <span role="alert" className="mt-1 block text-xs font-bold text-[#B91C1C]">This lesson is linked to a curriculum module. Reassign the module link before changing its language.</span>}</label>
            <label className="text-sm font-bold text-[#1E1B4B]">Category<div className="mt-2"><CustomSelect value={draft.category_code} onChange={(value) => { updateDraft('category_code', value); updateDraft('sort_order', nextLessonOrder(draft.language_code, value, draft.id)) }} options={categories.map(item => ({ value: item.code, label: item.name }))} /></div></label>
            <label className="text-sm font-bold text-[#1E1B4B]">Level<div className="mt-2"><CustomSelect value={draft.level} onChange={(value) => updateDraft('level', value as Lesson['level'])} options={['beginner','elementary','intermediate','advanced'].map(level => ({ value: level, label: level[0].toUpperCase() + level.slice(1) }))} /></div></label>
            <label className="text-sm font-bold text-[#1E1B4B] sm:col-span-2">Lesson title<input id="lesson-title" value={draft.title} onChange={(e) => updateDraft('title', e.target.value)} maxLength={160} aria-invalid={!!fieldErrors.title} className={`mt-2 w-full border-2 p-3 ${fieldErrors.title ? 'border-[#DC2626]' : 'border-[#1E1B4B]'}`} />{fieldError('title')}</label>
            <label className="text-sm font-bold text-[#1E1B4B]">URL slug<input id="lesson-slug" value={draft.slug} onChange={(e) => updateDraft('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} maxLength={120} placeholder="greetings-and-goodbyes" aria-invalid={!!fieldErrors.slug} className={`mt-2 w-full border-2 p-3 ${fieldErrors.slug ? 'border-[#DC2626]' : 'border-[#1E1B4B]'}`} />{fieldError('slug')}</label>
            <label className="text-sm font-bold text-[#1E1B4B] sm:col-span-2">Short summary<input id="lesson-summary" value={draft.summary} onChange={(e) => updateDraft('summary', e.target.value)} maxLength={600} aria-invalid={!!fieldErrors.summary} className={`mt-2 w-full border-2 p-3 ${fieldErrors.summary ? 'border-[#DC2626]' : 'border-[#1E1B4B]'}`} />{fieldError('summary')}</label>
            <label className="text-sm font-bold text-[#1E1B4B]">Estimated minutes<input type="number" min={1} max={180} value={draft.estimated_minutes} onChange={(e) => updateDraft('estimated_minutes', Number(e.target.value))} className="mt-2 w-full border-2 border-[#1E1B4B] p-3" /></label>
            <label className="text-sm font-bold text-[#1E1B4B]">Lesson order<input id="lesson-order" type="number" min={1} max={32767} value={draft.sort_order} onChange={(e) => updateDraft('sort_order', Number(e.target.value))} aria-invalid={!!fieldErrors.sort_order} className={`mt-2 w-full border-2 p-3 ${fieldErrors.sort_order ? 'border-[#DC2626]' : 'border-[#1E1B4B]'}`} />{fieldError('sort_order')}</label>
          </div>

          {showLessonPreview && (
            <LessonPreview
              title={draft.title}
              summary={draft.summary}
              languageCode={draft.language_code}
              level={draft.level}
              sections={(Array.isArray(draft.content.sections) ? draft.content.sections : []) as TeachingSection[]}
              exercises={draft.exercises.map((exercise) => ({
                exercise_type: exercise.exercise_type,
                prompt: exercise.prompt,
                options: exercise.options,
                hasAnswerKey: Boolean(exercise.expected_answer.trim()),
              }))}
              validation={validateLessonContentStructure({
                sections: (Array.isArray(draft.content.sections) ? draft.content.sections : []) as TeachingSection[],
                exercises: draft.exercises,
              })}
            />
          )}
          <section id="lesson-content" className="space-y-3" aria-invalid={!!fieldErrors.content}>
            <div><h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Teaching content</h3><p className="mt-1 text-sm text-[#4C477A]">Build the explanation learners study before attempting exercises. Add rules, vocabulary, examples, tables, guided steps and common mistakes.</p></div>
            <AdminTeachingContentEditor
              sections={(Array.isArray(draft.content.sections) ? draft.content.sections : []) as TeachingSection[]}
              onChange={(sections) => { updateDraft('content', { ...draft.content, sections }); setFieldErrors((current) => { const next = { ...current }; delete next.content; return next }) }}
            />
            {fieldErrors.content && <p role="alert" className="text-sm font-bold text-[#B91C1C]">Add at least one teaching block and give each block a heading.</p>}
          </section>

          <div id="lesson-exercises" tabIndex={-1} className="space-y-4">
            {fieldError('exercises')}
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-xl font-semibold text-[#1E1B4B]">Exercises and answer keys</h3><p className="text-sm text-[#4C477A]">Expected answers and explanations are sent only to the protected database function.</p></div><button onClick={() => updateDraft('exercises', [...draft.exercises, { exercise_type: 'multiple_choice', prompt: '', options: ['', '', '', ''], position: draft.exercises.length + 1, hint: '', expected_answer: '', explanation: '' }])} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]"><Plus size={16} /> Add exercise</button></div>
            {draft.exercises.map((exercise, index) => (
              <article key={exercise.id ?? index} className="space-y-3 border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                <div className="flex items-center justify-between"><h4 className="font-extrabold text-[#1E1B4B]">Exercise {index + 1}</h4><button onClick={() => updateDraft('exercises', draft.exercises.filter((_, i) => i !== index))} aria-label={`Remove exercise ${index + 1}`} className="border border-[#DC2626] p-1.5 text-[#991B1B] hover:bg-[#FEF2F2]"><Trash size={16} /></button></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-bold text-[#1E1B4B]">Activity type<div className="mt-1"><CustomSelect compact value={exercise.exercise_type} onChange={(value) => updateExercise(index, { exercise_type: value as Exercise['exercise_type'] })} options={['multiple_choice','fill_blank','listening','matching','sentence_order'].map(type => ({ value: type, label: ({ multiple_choice: 'Multiple choice', fill_blank: 'Fill in the blank', listening: 'Listening', matching: 'Matching pairs', sentence_order: 'Sentence arrangement' } as Record<string, string>)[type] }))} /></div></label>
                  <label className="text-sm font-bold text-[#1E1B4B]">{exercise.exercise_type === 'matching' ? 'Correct answer (JSON object)' : exercise.exercise_type === 'sentence_order' ? 'Correct answer (JSON array)' : 'Correct answer'}<input value={exercise.expected_answer} onChange={(e) => updateExercise(index, { expected_answer: e.target.value })} placeholder={exercise.exercise_type === 'matching' ? '{"bonjour":"hello","merci":"thank you"}' : exercise.exercise_type === 'sentence_order' ? '["Je","m’appelle","Lina","."]' : 'Enter the expected answer'} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2 font-mono text-xs" /></label>
                </div>
                <label className="block text-sm font-bold text-[#1E1B4B]">Question prompt<textarea rows={2} value={exercise.prompt} onChange={(e) => updateExercise(index, { prompt: e.target.value })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2" /></label>
                <label className="block text-sm font-bold text-[#1E1B4B]">{exercise.exercise_type === 'matching' ? 'Matching pairs (one pair per line: item :: meaning)' : exercise.exercise_type === 'sentence_order' ? 'Sentence words / punctuation (one token per line, in mixed order)' : 'Answer options (one per line)'}<textarea rows={4} value={exercise.options.join('\n')} onChange={(e) => updateExercise(index, { options: e.target.value.split('\n') })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2" /><span className="mt-1 block text-xs font-normal text-[#4C477A]">{exercise.exercise_type === 'matching' ? 'Example: bonjour :: hello. The correct answer must be a JSON object mapping each item to its meaning.' : exercise.exercise_type === 'sentence_order' ? 'Enter all tokens, including punctuation. The correct answer must be a JSON array in the intended sentence order.' : 'For multiple choice and listening, include the correct answer among the options. Fill-in-the-blank does not require options.'}</span></label>
                <label className="block text-sm font-bold text-[#1E1B4B]">Hint<input value={exercise.hint} onChange={(e) => updateExercise(index, { hint: e.target.value })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2" /></label>
                <label className="block text-sm font-bold text-[#1E1B4B]">Answer explanation<textarea rows={2} value={exercise.explanation} onChange={(e) => updateExercise(index, { explanation: e.target.value })} className="mt-1 w-full border-2 border-[#1E1B4B] bg-white p-2" /></label>
              </article>
            ))}
            {draft.exercises.length === 0 && <p className="border border-[#D4CCF7] bg-[#F5F3FF] p-4 text-sm text-[#4C477A]">Add at least one exercise before publishing this lesson.</p>}
          </div>

          <label className="flex items-center gap-3 border border-[#D4CCF7] bg-[#F5F3FF] p-4 text-sm font-bold text-[#1E1B4B]"><input type="checkbox" checked={draft.is_published} onChange={(e) => updateDraft('is_published', e.target.checked)} className="size-4 accent-[#834DFB]" /> Publish this lesson for learners</label>
          <div className="flex flex-wrap gap-3"><button disabled={saving} onClick={() => void saveLesson()} className="ln-primary-action inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"><FloppyDisk size={17} /> {saving ? 'Saving…' : 'Save lesson'}</button><button disabled={saving} onClick={() => setDraft(null)} className="border-2 border-[#1E1B4B] bg-white px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]">Cancel</button></div>
        </div>
      ) : (
        <div id="lesson-list" tabIndex={-1} className="border-2 border-[#1E1B4B] bg-white p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#D4CCF7] pb-4"><div><h2 className="font-display text-xl font-semibold text-[#1E1B4B]">Lessons</h2><p className="text-sm text-[#4C477A]">Select a lesson to edit its content and exercises.</p></div><button onClick={() => void loadContent()} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F5F3FF]"><ArrowsClockwise size={15} /> Refresh</button></div>
          <div className="mb-5 grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold text-[#1E1B4B]">Filter by language<div className="mt-1"><CustomSelect value={filterLanguage} onChange={setFilterLanguage} options={[{value:'all',label:'All languages'},...languages.map(item=>({value:item.code,label:item.name}))]}/></div></label><label className="text-sm font-bold text-[#1E1B4B]">Filter by level<div className="mt-1"><CustomSelect value={filterLevel} onChange={setFilterLevel} options={[{value:'all',label:'All levels'},...['beginner','elementary','intermediate','advanced'].map(level=>({value:level,label:level[0].toUpperCase()+level.slice(1)}))]}/></div></label></div>
          {loading ? <p className="py-8 text-center text-sm text-[#4C477A]">Loading content…</p> : visibleLessons.length === 0 ? <p className="py-8 text-center text-sm text-[#4C477A]">No lessons match these filters.</p> : <div className="overflow-x-auto border border-[#D4CCF7]"><table className="w-full text-left text-sm"><thead className="border-b-2 border-[#1E1B4B] bg-[#F5F3FF] text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]"><tr><th className="px-4 py-3">Lesson</th><th className="px-4 py-3">Language & level</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[#D4CCF7]">{visibleLessons.map((lesson) => <tr key={lesson.id} className="hover:bg-[#F9F8FF]"><td className="px-4 py-3 font-bold text-[#1E1B4B]">{lesson.title}</td><td className="px-4 py-3 text-xs text-[#4C477A]">{languages.find((item) => item.code === lesson.language_code)?.name ?? lesson.language_code} · {lesson.level} · {lesson.exercises?.length ?? 0} exercises</td><td className="px-4 py-3"><span className={`inline-block border px-2.5 py-0.5 text-xs font-bold ${lesson.is_published ? 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]' : 'border-[#D4CCF7] bg-[#F5F3FF] text-[#4C477A]'}`}>{lesson.is_published ? 'Published' : 'Draft'}</span></td><td className="px-4 py-3 text-right"><div className="inline-flex gap-2"><button onClick={() => { const next = structuredClone(lesson); setAuditBaseline(auditLessonQuality(lesson)); setLastAuditComparison(null); setDraft(next); setFieldErrors({}); setMessage('') }} className="border border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-bold text-[#1E1B4B] hover:bg-[#ECE8FF]">Edit</button><button onClick={() => void deleteLesson(lesson)} aria-label={`Delete ${lesson.title}`} className="border border-[#DC2626] bg-white px-3 py-1.5 text-xs font-bold text-[#991B1B] hover:bg-[#FEF2F2]">Delete</button></div></td></tr>)}</tbody></table></div>}
        </div>
      )}
      {!draft && (
        <CurriculumQualityDashboard
          lessons={lessons}
          onRefresh={() => { void loadContent() }}
          auditComparison={lastAuditComparison}
          loading={loading}
          onEditLesson={(lessonId) => {
            const found = lessons.find((l) => l.id === lessonId || l.title === lessonId)
            if (found) {
              setAuditBaseline(auditLessonQuality(found))
              setLastAuditComparison(null)
              setDraft(structuredClone(found)); setShowLessonPreview(false)
              setFieldErrors({})
              setMessage('')
            }
          }}
        />
      )}
      </div>
      {activeSection === 'vocabulary' && <AdminVocabulary />}
      {activeSection === 'issues' && <AdminLessonIssueReports />}
    </section>
  )
}
