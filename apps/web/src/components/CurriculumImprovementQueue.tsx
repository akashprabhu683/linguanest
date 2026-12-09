import { useMemo, useState } from 'react'
import { buildImprovementQueue } from '../lib/curriculumImprovement'
import type { LessonAuditResult } from '../lib/curriculumQuality'

const severityStyles: Record<string, string> = {
  Critical: 'border-[#991B1B] bg-[#FEF2F2] text-[#991B1B]',
  'Needs Improvement': 'border-[#1E1B4B] bg-[#F0E100] text-[#1E1B4B]',
  'Insufficient Data': 'border-[#D4CCF7] bg-[#F5F3FF] text-[#4C477A]',
}

export function CurriculumImprovementQueue({
  audits,
  onEditLesson,
  onRefresh,
  refreshing = false,
}: {
  audits: LessonAuditResult[]
  onEditLesson: (lessonId: string) => void
  onRefresh: () => void
  refreshing?: boolean
}) {
  const [language, setLanguage] = useState('all')
  const [query, setQuery] = useState('')
  const queue = useMemo(() => buildImprovementQueue(audits), [audits])
  const visible = queue.filter((item) =>
    (language === 'all' || item.languageCode === language)
    && (!query.trim() || item.title.toLowerCase().includes(query.trim().toLowerCase())),
  )
  const criticalCount = queue.filter((item) => item.severity === 'Critical').length
  const needsWorkCount = queue.filter((item) => item.severity === 'Needs Improvement').length
  const insufficientCount = queue.filter((item) => item.severity === 'Insufficient Data').length

  return (
    <section className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#D4CCF7] pb-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Admin remediation workspace</p>
          <h3 className="font-display mt-1 text-xl font-semibold text-[#1E1B4B]">Curriculum Improvement Queue</h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-[#4C477A]">Work through detected structural issues, edit the source lesson, then refresh to run the audit against the saved content.</p>
        </div>
        <button type="button" onClick={onRefresh} disabled={refreshing} className="border-2 border-[#1E1B4B] bg-white px-3 py-2 text-xs font-extrabold uppercase text-[#1E1B4B] hover:bg-[#834DFB] hover:text-white disabled:opacity-50">
          {refreshing ? 'Re-auditing…' : 'Re-audit curriculum'}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 border-2 border-[#1E1B4B] bg-white">
        <div className="border-r border-[#D4CCF7] p-3"><p className="text-[10px] font-extrabold uppercase text-[#991B1B]">Critical</p><p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B]">{criticalCount}</p></div>
        <div className="border-r border-[#D4CCF7] p-3"><p className="text-[10px] font-extrabold uppercase text-[#4C477A]">Needs improvement</p><p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B]">{needsWorkCount}</p></div>
        <div className="p-3"><p className="text-[10px] font-extrabold uppercase text-[#4C477A]">Insufficient data</p><p className="mt-1 font-mono text-2xl font-bold text-[#1E1B4B]">{insufficientCount}</p></div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <input aria-label="Search improvement queue" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search lesson title…" className="min-w-[180px] flex-1 border-2 border-[#1E1B4B] bg-white px-3 py-2 text-xs font-semibold text-[#1E1B4B]" />
        <select aria-label="Filter improvement queue by language" value={language} onChange={(event) => setLanguage(event.target.value)} className="border-2 border-[#1E1B4B] bg-white px-3 py-2 text-xs font-bold text-[#1E1B4B]">
          <option value="all">All languages</option>
          {[...new Set(queue.map((item) => item.languageCode))].sort().map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="mt-4 border-2 border-dashed border-[#1E1B4B] bg-white p-5 text-sm text-[#4C477A]">
          {queue.length === 0 ? 'No structural issues are currently detected. The latest loaded curriculum audit is clear.' : 'No lessons match this search or language filter.'}
        </div>
      ) : (
        <div className="mt-4 divide-y-2 divide-[#D4CCF7] border-2 border-[#1E1B4B] bg-white">
          {visible.slice(0, 30).map((item) => (
            <article key={item.lessonId} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`border px-2 py-0.5 text-[10px] font-extrabold uppercase ${severityStyles[item.severity] ?? severityStyles['Insufficient Data']}`}>{item.severity}</span>
                    <span className="font-mono text-[10px] font-bold text-[#834DFB]">{item.languageCode.toUpperCase()} · {item.level} · {item.score === null ? 'Not scored' : `${item.score}%`}</span>
                  </div>
                  <h4 className="mt-1.5 text-sm font-bold text-[#1E1B4B]">{item.title}</h4>
                </div>
                <button type="button" onClick={() => onEditLesson(item.lessonId)} className="shrink-0 border-2 border-[#1E1B4B] bg-white px-3 py-1.5 text-[11px] font-extrabold uppercase text-[#1E1B4B] hover:bg-[#834DFB] hover:text-white">Open lesson editor</button>
              </div>
              <ul className="mt-3 space-y-2">
                {item.issues.map((issue) => (
                  <li key={issue.checkId} className="border-l-2 border-[#834DFB] pl-3">
                    <p className="text-xs font-bold text-[#1E1B4B]">{issue.label}</p>
                    <p className="mt-0.5 text-xs leading-5 text-[#4C477A]">{issue.reason}</p>
                  </li>
                ))}
              </ul>
            </article>
          ))}
          {visible.length > 30 && <p className="border-t border-[#D4CCF7] p-3 text-xs text-[#4C477A]">Showing 30 of {visible.length} matching lessons. Refine the filters to narrow the queue.</p>}
        </div>
      )}
      <p className="mt-3 text-[11px] leading-5 text-[#4C477A]">Queue status is derived from the latest audit, not saved as a separate completion record. Structural checks do not validate linguistic accuracy.</p>
    </section>
  )
}
