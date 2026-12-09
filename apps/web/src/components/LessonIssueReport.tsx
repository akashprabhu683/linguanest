import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import {
  LESSON_ISSUE_TYPES,
  lessonIssueStatusLabel,
  validateLessonIssueDetails,
  normalizeLessonIssueContext,
  type LessonIssueType,
  type LessonIssueStatus,
} from '../lib/lessonIssueReporting'

type LearnerReport = {
  id: string
  issue_type: LessonIssueType
  status: LessonIssueStatus
  admin_response: string | null
  created_at: string
}
type Props = { lessonId: string; lessonTitle: string }

function reportingUnavailable(error: { code?: string; message?: string }) {
  return error.code === 'PGRST205' || error.code === '42P01'
    ? 'Issue reporting will become available after the LinguaNest database update is applied.'
    : 'We could not load your reports. Check your connection and try again.'
}

export function LessonIssueReport({ lessonId, lessonTitle }: Props) {
  const [open, setOpen] = useState(false)
  const [issueType, setIssueType] = useState<LessonIssueType>('unclear_explanation')
  const [details, setDetails] = useState('')
  const [context, setContext] = useState('')
  const [reports, setReports] = useState<LearnerReport[]>([])
  const [reportsLoaded, setReportsLoaded] = useState(false)
  const [loadingReports, setLoadingReports] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function loadReports() {
    if (!supabase || loadingReports || reportsLoaded) return
    setLoadingReports(true)
    const { data: authData } = await supabase.auth.getUser()
    if (!authData.user) {
      setErrorMessage('Sign in again to view or submit reports.')
      setLoadingReports(false)
      setReportsLoaded(true)
      return
    }
    const result = await supabase.from('lesson_issue_reports')
      .select('id,issue_type,status,admin_response,created_at')
      .eq('user_id', authData.user.id)
      .eq('lesson_id', lessonId)
      .order('created_at', { ascending: false })
      .limit(5)
    if (result.error) setErrorMessage(reportingUnavailable(result.error))
    else setReports((result.data ?? []) as LearnerReport[])
    setLoadingReports(false)
    setReportsLoaded(true)
  }

  function openReportPanel() {
    setOpen((current) => !current)
    setMessage('')
    setErrorMessage('')
    if (!open) void loadReports()
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || submitting) return
    const validationError = validateLessonIssueDetails(details)
    if (validationError) {
      setErrorMessage(validationError)
      return
    }
    setSubmitting(true)
    setErrorMessage('')
    setMessage('')
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError || !authData.user) throw authError ?? new Error('Sign in again to submit a report.')
      const result = await supabase.from('lesson_issue_reports').insert({
        user_id: authData.user.id,
        lesson_id: lessonId,
        issue_type: issueType,
        details: details.trim(),
        context_text: normalizeLessonIssueContext(context),
      }).select('id,issue_type,status,admin_response,created_at').single()
      if (result.error) throw result.error
      setReports((current) => [result.data as LearnerReport, ...current].slice(0, 5))
      setReportsLoaded(true)
      setDetails('')
      setContext('')
      setMessage('Your report has been submitted. It is now in the admin review queue.')
    } catch (cause) {
      const error = cause as { code?: string; message?: string }
      setErrorMessage(error.code === 'PGRST205' || error.code === '42P01'
        ? 'Issue reporting is not active yet. The database migration must be applied first.'
        : error.message?.includes('no longer available')
          ? 'This lesson is no longer available for reporting. Refresh the learning path.'
          : 'We could not submit your report. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mt-8 border-2 border-[#1E1B4B] bg-[#F5F3FF]">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Help improve this lesson</p><h3 className="mt-1 font-display text-lg font-semibold text-[#1E1B4B]">Found something that needs attention?</h3><p className="mt-1 text-xs leading-5 text-[#4C477A]">Report a translation, explanation, audio, or exercise issue for this lesson.</p></div>
        <button type="button" onClick={openReportPanel} aria-expanded={open} className="shrink-0 border-2 border-[#1E1B4B] bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B] hover:bg-[#F0E100]">{open ? 'Close report' : 'Report an issue'}</button>
      </div>
      {open && (
        <div className="space-y-5 border-t border-[#D4CCF7] bg-white p-4 sm:p-5">
          <form onSubmit={submitReport} className="space-y-4">
            <div><p className="text-xs font-bold text-[#1E1B4B]">Lesson</p><p className="mt-1 text-sm text-[#4C477A]">{lessonTitle}</p></div>
            <label className="block text-xs font-bold text-[#1E1B4B]">What is the issue?
              <select value={issueType} onChange={(event) => setIssueType(event.target.value as LessonIssueType)} className="mt-2 w-full border-2 border-[#D4CCF7] bg-white px-3 py-3 text-sm text-[#1E1B4B] focus:border-[#834DFB] focus:outline-none">
                {LESSON_ISSUE_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="block text-xs font-bold text-[#1E1B4B]">Describe what went wrong
              <textarea value={details} onChange={(event) => setDetails(event.target.value)} minLength={15} maxLength={1200} rows={4} required placeholder="Explain what is incorrect, unclear, or not working…" className="mt-2 w-full resize-y border-2 border-[#D4CCF7] bg-white p-3 text-sm leading-6 text-[#1E1B4B] focus:border-[#834DFB] focus:outline-none" />
              <span className="mt-1 block text-right font-mono text-[10px] text-[#6B668D]">{details.length}/1200</span>
            </label>
            <label className="block text-xs font-bold text-[#1E1B4B]">Specific word, sentence, or exercise (optional)
              <input value={context} onChange={(event) => setContext(event.target.value)} maxLength={300} placeholder="Point us to the part of the lesson…" className="mt-2 w-full border-2 border-[#D4CCF7] bg-white px-3 py-3 text-sm text-[#1E1B4B] focus:border-[#834DFB] focus:outline-none" />
            </label>
            <p className="text-[11px] leading-5 text-[#6B668D]">Do not include passwords, contact details, or other personal information. Reports are visible only to you and LinguaNest administrators.</p>
            {errorMessage && <p role="alert" className="border-l-2 border-[#B45309] bg-[#FEF3C7] px-3 py-2 text-xs leading-5 text-[#92400E]">{errorMessage}</p>}
            {message && <p role="status" className="border-l-2 border-[#166534] bg-[#DCFCE7] px-3 py-2 text-xs leading-5 text-[#166534]">{message}</p>}
            <button type="submit" disabled={submitting} className="border-2 border-[#1E1B4B] bg-[#834DFB] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Submitting…' : 'Submit report'}</button>
          </form>
          {loadingReports && <p className="text-xs text-[#6B668D]">Loading your reports…</p>}
          {reports.length > 0 && <div className="border-t border-[#D4CCF7] pt-4"><h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1E1B4B]">Your recent reports for this lesson</h4><ul className="mt-3 space-y-3">{reports.map((report) => <li key={report.id} className="border-l-2 border-[#834DFB] pl-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-[#1E1B4B]">{LESSON_ISSUE_TYPES.find((item) => item.value === report.issue_type)?.label ?? 'Other issue'}</span><span className="font-mono text-[10px] font-bold text-[#6B668D]">{lessonIssueStatusLabel(report.status)}</span></div>{report.admin_response && <p className="mt-1 text-xs leading-5 text-[#4C477A]">Admin response: {report.admin_response}</p>}<p className="mt-1 text-[10px] text-[#8A86A8]">{new Date(report.created_at).toLocaleDateString()}</p></li>)}</ul></div>}
        </div>
      )}
    </section>
  )
}
