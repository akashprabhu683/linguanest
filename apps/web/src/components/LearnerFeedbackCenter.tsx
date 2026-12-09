import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeftIcon as ArrowLeft, ArrowClockwiseIcon as Refresh, MagnifyingGlassIcon as Search } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import { LESSON_ISSUE_STATUSES, lessonIssueStatusLabel, lessonIssueTypeLabel, type LessonIssueStatus } from '../lib/lessonIssueReporting'

type FeedbackReport = {
  id: string; lesson_id: string | null; lesson_title: string; language_code: string; issue_type: string
  details: string; context_text: string | null; status: LessonIssueStatus; admin_response: string | null
  created_at: string; updated_at: string
}
const statusStyles: Record<LessonIssueStatus, string> = {
  open: 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]', reviewing: 'border-[#834DFB] bg-[#EDE9FE] text-[#1E1B4B]',
  resolved: 'border-[#166534] bg-[#DCFCE7] text-[#166534]', dismissed: 'border-[#6B668D] bg-[#F5F3FF] text-[#4C477A]',
}
function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
export function LearnerFeedbackCenter() {
  const [reports, setReports] = useState<FeedbackReport[]>([])
  const [status, setStatus] = useState<'all' | LessonIssueStatus>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loadReports = useCallback(async () => {
    if (!supabase) { setError('The feedback service is unavailable. Refresh the page and try again.'); setLoading(false); return }
    setLoading(true); setError('')
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError || !authData.user) throw new Error('Your session has expired. Sign in again to view your reports.')
      const { data, error: queryError } = await supabase.from('lesson_issue_reports')
        .select('id,lesson_id,lesson_title,language_code,issue_type,details,context_text,status,admin_response,created_at,updated_at')
        .eq('user_id', authData.user.id).order('created_at', { ascending: false }).limit(500)
      if (queryError) throw queryError
      setReports((data ?? []) as FeedbackReport[])
    } catch (cause) {
      const candidate = cause as { code?: string; message?: string }
      setError(candidate.code === 'PGRST205' || candidate.code === '42P01'
        ? 'The feedback center is temporarily unavailable because the reporting table could not be found.'
        : candidate.message?.includes('session has expired') ? candidate.message
          : 'We could not load your reports. Check your connection and try again.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void loadReports() }, [loadReports])
  const filteredReports = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    return reports.filter(report => {
      if (status !== 'all' && report.status !== status) return false
      return !term || [report.lesson_title, report.details, report.context_text ?? '', lessonIssueTypeLabel(report.issue_type)]
        .some(value => value.toLocaleLowerCase().includes(term))
    })
  }, [reports, search, status])
  const counts = useMemo(() => ({
    all: reports.length, open: reports.filter(r => r.status === 'open').length,
    reviewing: reports.filter(r => r.status === 'reviewing').length,
    resolved: reports.filter(r => r.status === 'resolved').length,
    dismissed: reports.filter(r => r.status === 'dismissed').length,
  }), [reports])
  return (
    <section id="my-issue-reports" className="scroll-mt-24 space-y-5" aria-labelledby="feedback-center-title">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Learner support</p><h2 id="feedback-center-title" className="font-display mt-1 text-2xl font-semibold text-[#1E1B4B]">My lesson reports</h2><p className="mt-1 text-sm text-[#4C477A]">Track the issues you have reported and read responses from the LinguaNest team.</p></div>
        <button type="button" onClick={() => void loadReports()} disabled={loading} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-white px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F0E100] disabled:opacity-50"><Refresh size={16} /> Refresh</button></div>
      <div className="grid grid-cols-2 gap-px border-2 border-[#1E1B4B] bg-[#1E1B4B] sm:grid-cols-5">
        {[{ key: 'all', label: 'All reports' }, ...LESSON_ISSUE_STATUSES.map(item => ({ key: item.value, label: item.label }))].map(item => (
          <button key={item.key} type="button" onClick={() => setStatus(item.key as 'all' | LessonIssueStatus)} aria-pressed={status === item.key} className={`bg-white px-3 py-3 text-left transition hover:bg-[#F5F3FF] ${status === item.key ? 'bg-[#F0E100] hover:bg-[#F0E100]' : ''}`}>
            <span className="block font-mono text-xl font-bold tabular-nums text-[#1E1B4B]">{counts[item.key as keyof typeof counts]}</span><span className="mt-1 block text-[10px] font-extrabold uppercase tracking-wider text-[#4C477A]">{item.label}</span>
          </button>))}
      </div>
      <label className="flex items-center gap-3 border-2 border-[#1E1B4B] bg-white px-4 py-3"><Search size={19} className="shrink-0 text-[#834DFB]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search lesson, issue type, or description…" aria-label="Search lesson reports" className="min-w-0 flex-1 bg-transparent text-sm text-[#1E1B4B] outline-none placeholder:text-[#777293]" />{search && <button type="button" onClick={() => setSearch('')} className="text-xs font-bold text-[#834DFB] underline">Clear</button>}</label>
      {error && <div role="alert" className="border-l-4 border-[#B45309] bg-[#FEF3C7] p-4 text-sm text-[#78350F]"><p>{error}</p><button type="button" onClick={() => void loadReports()} className="mt-2 font-bold underline">Try again</button></div>}
      {loading ? <p role="status" className="border border-[#D4CCF7] bg-white p-6 text-sm text-[#4C477A]">Loading your lesson reports…</p>
        : filteredReports.length === 0 ? <div className="border-2 border-dashed border-[#D4CCF7] bg-white px-5 py-10 text-center"><h3 className="font-display text-lg font-semibold text-[#1E1B4B]">{reports.length === 0 ? 'No reports submitted yet' : 'No matching reports'}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#4C477A]">{reports.length === 0 ? 'When you report a problem from a lesson, its status and any team response will appear here.' : 'Try a different search term or status filter.'}</p>{reports.length === 0 && <a href="#learning-paths" className="mt-4 inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#6D28D9]"><ArrowLeft size={15} /> Browse lessons</a>}</div>
        : <div className="space-y-3">{filteredReports.map(report => <article key={report.id} className="border-2 border-[#1E1B4B] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#834DFB]">{report.language_code.toUpperCase()} · {lessonIssueTypeLabel(report.issue_type)}</p><h3 className="mt-1 font-display text-lg font-semibold text-[#1E1B4B]">{report.lesson_title || 'Lesson no longer available'}</h3></div>
            <span className={`shrink-0 border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${statusStyles[report.status] ?? statusStyles.open}`}>{lessonIssueStatusLabel(report.status)}</span></div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#4C477A]">{report.details}</p>
          {report.context_text && <p className="mt-2 border-l-2 border-[#D4CCF7] pl-3 text-xs leading-5 text-[#6B668D]">Location in lesson: {report.context_text}</p>}
          {report.admin_response && <div className="mt-4 border-l-4 border-[#834DFB] bg-[#F5F3FF] p-4"><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#834DFB]">Response from LinguaNest</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#1E1B4B]">{report.admin_response}</p><p className="mt-2 text-[10px] text-[#6B668D]">Updated {formatDate(report.updated_at)}</p></div>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#D4CCF7] pt-3"><p className="text-[10px] text-[#6B668D]">Submitted {formatDate(report.created_at)}</p><a href="#learning-paths" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#834DFB] underline-offset-4 hover:underline">Return to learning path <ArrowLeft size={14} /></a></div>
        </article>)}</div>}
      <p className="text-[10px] leading-5 text-[#777293]">Your reports are private to your account and authorized LinguaNest administrators. The center displays up to the 500 most recent reports.</p>
    </section>
  )
}
