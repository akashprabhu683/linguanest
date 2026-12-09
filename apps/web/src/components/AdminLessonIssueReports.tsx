import { useEffect, useMemo, useState } from 'react'
import { ArrowsClockwiseIcon as Refresh, CheckCircleIcon as CheckCircle, FloppyDiskIcon as Save } from '@phosphor-icons/react'
import { supabase } from '../lib/supabase'
import {
  LESSON_ISSUE_STATUSES,
  lessonIssueStatusLabel,
  lessonIssueTypeLabel,
  type LessonIssueStatus,
  type LessonIssueType,
} from '../lib/lessonIssueReporting'

type IssueReport = {
  id: string
  user_id: string
  lesson_id: string | null
  lesson_title: string
  language_code: string
  issue_type: LessonIssueType
  details: string
  context_text: string | null
  status: LessonIssueStatus
  admin_response: string | null
  created_at: string
  updated_at: string
}

function missingTable(error: { code?: string }) {
  return error.code === 'PGRST205' || error.code === '42P01'
}

export function AdminLessonIssueReports() {
  const [reports, setReports] = useState<IssueReport[]>([])
  const [responses, setResponses] = useState<Record<string, string>>({})
  const [statusFilter, setStatusFilter] = useState('open')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [message, setMessage] = useState('')

  async function loadReports() {
    if (!supabase) {
      setErrorMessage('The database connection is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setErrorMessage('')
    const result = await supabase.from('lesson_issue_reports')
      .select('id,user_id,lesson_id,lesson_title,language_code,issue_type,details,context_text,status,admin_response,created_at,updated_at')
      .order('created_at', { ascending: false })
      .limit(250)
    if (result.error) {
      setErrorMessage(missingTable(result.error)
        ? 'The lesson issue reporting migration has not been applied to the database yet.'
        : 'We could not load issue reports. Check your administrator access and try again.')
    } else {
      const rows = (result.data ?? []) as IssueReport[]
      setReports(rows)
      setResponses(Object.fromEntries(rows.map((report) => [report.id, report.admin_response ?? ''])))
    }
    setLoading(false)
  }

  useEffect(() => { void loadReports() }, [])

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase()
    return reports.filter((report) =>
      (statusFilter === 'all' || report.status === statusFilter)
      && (!query || [report.lesson_title, report.details, report.context_text ?? '', report.language_code, lessonIssueTypeLabel(report.issue_type)]
        .some((value) => value.toLowerCase().includes(query))),
    )
  }, [reports, statusFilter, search])

  async function updateStatus(report: IssueReport, status: LessonIssueStatus) {
    if (!supabase || savingId) return
    setSavingId(report.id)
    setMessage('')
    setErrorMessage('')
    const result = await supabase.from('lesson_issue_reports')
      .update({ status })
      .eq('id', report.id)
      .select('id,status,updated_at')
      .single()
    if (result.error) setErrorMessage('We could not update this report. Refresh the queue and retry.')
    else {
      setReports((current) => current.map((item) => item.id === report.id ? { ...item, status: result.data.status, updated_at: result.data.updated_at } : item))
      setMessage('Report status updated.')
    }
    setSavingId(null)
  }

  async function saveResponse(report: IssueReport) {
    if (!supabase || savingId) return
    const response = (responses[report.id] ?? '').trim()
    if (response.length > 600) {
      setErrorMessage('Keep the response under 600 characters.')
      return
    }
    setSavingId(report.id)
    setMessage('')
    setErrorMessage('')
    const result = await supabase.from('lesson_issue_reports')
      .update({ admin_response: response || null })
      .eq('id', report.id)
      .select('id,admin_response,updated_at')
      .single()
    if (result.error) setErrorMessage('We could not save the response. Refresh the queue and retry.')
    else {
      setReports((current) => current.map((item) => item.id === report.id ? { ...item, admin_response: result.data.admin_response, updated_at: result.data.updated_at } : item))
      setMessage('Learner response saved.')
    }
    setSavingId(null)
  }

  const openCount = reports.filter((report) => report.status === 'open').length
  const reviewCount = reports.filter((report) => report.status === 'reviewing').length

  return (
    <section className="space-y-5">
      <header className="border-2 border-[#1E1B4B] bg-[#1E1B4B] p-5 text-white sm:p-6">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F0E100]">Learner feedback</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4"><div><h2 className="font-display text-2xl font-semibold">Lesson issue reports</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-white/75">Review reported content problems, update their status, and send a response visible to the learner.</p></div><button type="button" onClick={() => void loadReports()} disabled={loading} className="inline-flex items-center gap-2 border border-white/50 px-3 py-2 text-xs font-bold hover:bg-white/10 disabled:opacity-50"><Refresh size={15} /> Refresh queue</button></div>
        <div className="mt-5 flex flex-wrap gap-3"><span className="border border-white/25 px-3 py-2 font-mono text-xs font-bold">{reports.length} total</span><span className="border border-[#F0E100] bg-[#F0E100] px-3 py-2 font-mono text-xs font-extrabold text-[#1E1B4B]">{openCount} open</span><span className="border border-white/25 px-3 py-2 font-mono text-xs font-bold">{reviewCount} under review</span></div>
      </header>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <label className="text-xs font-bold text-[#1E1B4B]">Search reports<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Lesson, language, issue, or description…" className="mt-2 w-full border-2 border-[#D4CCF7] bg-white px-3 py-3 text-sm font-normal text-[#1E1B4B] focus:border-[#834DFB] focus:outline-none" /></label>
        <label className="text-xs font-bold text-[#1E1B4B]">Status filter<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-2 w-full border-2 border-[#D4CCF7] bg-white px-3 py-3 text-sm text-[#1E1B4B] focus:border-[#834DFB] focus:outline-none"><option value="open">Open</option><option value="reviewing">Under review</option><option value="resolved">Resolved</option><option value="dismissed">Closed</option><option value="all">All statuses</option></select></label>
      </div>
      {errorMessage && <p role="alert" className="border-l-2 border-[#B45309] bg-[#FEF3C7] px-4 py-3 text-sm leading-6 text-[#92400E]">{errorMessage}</p>}
      {message && <p role="status" className="border-l-2 border-[#166534] bg-[#DCFCE7] px-4 py-3 text-sm text-[#166534]">{message}</p>}
      {loading ? <p className="border border-[#D4CCF7] bg-white p-6 text-sm text-[#4C477A]">Loading issue reports…</p>
        : filteredReports.length === 0 ? <div className="border-2 border-dashed border-[#D4CCF7] bg-white p-8 text-center"><CheckCircle size={28} className="mx-auto text-[#834DFB]" /><h3 className="mt-3 font-display text-lg font-semibold text-[#1E1B4B]">No reports in this view</h3><p className="mt-1 text-sm text-[#6B668D]">{reports.length ? 'Try a different status or search term.' : 'New learner reports will appear here.'}</p></div>
        : <div className="space-y-4">{filteredReports.map((report) => (
          <article key={report.id} className="border-2 border-[#1E1B4B] bg-white">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D4CCF7] bg-[#F5F3FF] p-4">
              <div><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#834DFB]">{lessonIssueTypeLabel(report.issue_type)} · {report.language_code.toUpperCase()}</p><h3 className="mt-1 font-display text-lg font-semibold text-[#1E1B4B]">{report.lesson_title}</h3><p className="mt-1 text-[11px] text-[#6B668D]">Submitted {new Date(report.created_at).toLocaleString()}</p></div>
              <span className="border border-[#D4CCF7] bg-white px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#4C477A]">{lessonIssueStatusLabel(report.status)}</span>
            </div>
            <div className="space-y-4 p-4">
              <div><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6B668D]">Learner description</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#1E1B4B]">{report.details}</p>{report.context_text && <p className="mt-2 border-l-2 border-[#834DFB] pl-3 text-xs leading-5 text-[#4C477A]">Specific context: {report.context_text}</p>}</div>
              <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
                <label className="text-xs font-bold text-[#1E1B4B]">Update status<select value={report.status} onChange={(event) => void updateStatus(report, event.target.value as LessonIssueStatus)} disabled={savingId === report.id || savingId !== null} className="mt-2 w-full border-2 border-[#D4CCF7] bg-white px-3 py-2.5 text-sm text-[#1E1B4B] disabled:opacity-50">{LESSON_ISSUE_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
                <label className="text-xs font-bold text-[#1E1B4B]">Response to learner<textarea value={responses[report.id] ?? ''} onChange={(event) => setResponses((current) => ({ ...current, [report.id]: event.target.value }))} rows={2} maxLength={600} placeholder="Optional update or explanation visible to the learner…" className="mt-2 w-full resize-y border-2 border-[#D4CCF7] bg-white p-3 text-sm leading-5 text-[#1E1B4B] focus:border-[#834DFB] focus:outline-none" /><span className="mt-1 block text-right font-mono text-[10px] text-[#6B668D]">{(responses[report.id] ?? '').length}/600</span></label>
              </div>
              <div className="flex justify-end"><button type="button" onClick={() => void saveResponse(report)} disabled={savingId !== null || (responses[report.id] ?? '').trim() === (report.admin_response ?? '')} className="inline-flex items-center gap-2 border-2 border-[#1E1B4B] bg-[#834DFB] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-50"><Save size={15} /> {savingId === report.id ? 'Saving…' : 'Save response'}</button></div>
            </div>
          </article>
        ))}</div>}
    </section>
  )
}
