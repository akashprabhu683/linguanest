import { useMemo, useState } from 'react'
import { CurriculumImprovementQueue } from './CurriculumImprovementQueue'
import { compareLessonAudits } from '../lib/curriculumImprovement'
import {
  CheckCircleIcon as CheckCircle,
  MagnifyingGlassIcon as MagnifyingGlass,
  PencilSimpleIcon as PencilSimple,
  WarningCircleIcon as WarningCircle,
} from '@phosphor-icons/react'
import {
  EXERCISE_TYPES,
  SUPPORTED_LANGUAGES,
  analyzeExerciseCoverage,
  auditLessonQuality,
  computeCurriculumCoverage,
  generateAdminRecommendations,
  type AuditLessonInput,
  type LessonAuditResult,
  type QualitySeverity,
} from '../lib/curriculumQuality'

const SEVERITY_ORDER: Record<QualitySeverity, number> = {
  Critical: 0,
  'Needs Improvement': 1,
  'Insufficient Data': 2,
  'Structurally Complete': 3,
}

export function CurriculumQualityDashboard({
  lessons,
  loading,
  onEditLesson,
  onRefresh,
  auditComparison,
}: {
  lessons: AuditLessonInput[]
  loading: boolean
  onEditLesson: (lessonId: string) => void
  onRefresh: () => void
  auditComparison?: { before: LessonAuditResult; after: LessonAuditResult } | null
}) {
  const [filterLanguage, setFilterLanguage] = useState('all')
  const [filterLevel, setFilterLevel] = useState('all')
  const [filterStatus, setFilterStatus] = useState<'all' | 'published' | 'draft'>('all')
  const [filterSeverity, setFilterSeverity] = useState<'all' | QualitySeverity>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'severity' | 'score_asc' | 'score_desc'>('severity')

  const audits = useMemo(() => lessons.map(auditLessonQuality), [lessons])
  const coverage = useMemo(() => computeCurriculumCoverage(lessons, audits, SUPPORTED_LANGUAGES), [lessons, audits])
  const exerciseCoverage = useMemo(() => analyzeExerciseCoverage(lessons), [lessons])
  const recommendations = useMemo(
    () => generateAdminRecommendations(audits, coverage, exerciseCoverage),
    [audits, coverage, exerciseCoverage],
  )

  const filteredAudits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = audits.filter((a) => {
      if (filterLanguage !== 'all' && a.languageCode !== filterLanguage) return false
      if (filterLevel !== 'all' && a.level !== filterLevel) return false
      if (filterStatus === 'published' && !a.isPublished) return false
      if (filterStatus === 'draft' && a.isPublished) return false
      if (filterSeverity !== 'all' && a.severity !== filterSeverity) return false
      if (q && !a.title.toLowerCase().includes(q)) return false
      return true
    })

    return list.sort((a, b) => {
      if (sortBy === 'severity') {
        const diff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
        if (diff !== 0) return diff
        return (a.score ?? -1) - (b.score ?? -1)
      }
      if (sortBy === 'score_asc') return (a.score ?? -1) - (b.score ?? -1)
      return (b.score ?? -1) - (a.score ?? -1)
    })
  }, [audits, filterLanguage, filterLevel, filterStatus, filterSeverity, searchQuery, sortBy])

  if (loading) {
    return (
      <div className="mt-6 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-6 text-sm font-semibold text-[#4C477A]">
        Running curriculum quality &amp; coverage audit…
      </div>
    )
  }

  return (
    <section className="mt-8 space-y-8 border-2 border-[#1E1B4B] bg-white p-6 shadow-[8px_8px_0_0_#1E1B4B] sm:p-8">
      <div className="border-b-2 border-[#D4CCF7] pb-5">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#834DFB]">Admin Quality Audit</p>
        <h2 className="font-display mt-2 text-2xl font-semibold text-[#1E1B4B]">
          Curriculum Quality &amp; Coverage Dashboard
        </h2>
        <p className="mt-1.5 text-sm text-[#4C477A]">
          Read-only structural audit across all 10 supported languages. Structural completeness does not measure linguistic accuracy.
        </p>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div>
          <h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Prioritized Recommendations</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {recommendations.map((rec) => (
              <div key={rec.id} className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-4">
                <div className="flex items-center gap-2">
                  <span className={`border border-[#1E1B4B] px-2 py-0.5 text-[10px] font-extrabold uppercase ${rec.priority === 'high' ? 'bg-[#F0E100] text-[#1E1B4B]' : 'bg-white text-[#1E1B4B]'}`}>
                    {rec.priority}
                  </span>
                  <p className="text-sm font-bold text-[#1E1B4B]">{rec.title}</p>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-[#4C477A]">{rec.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <CurriculumImprovementQueue audits={audits} onEditLesson={onEditLesson} onRefresh={onRefresh} />

      {auditComparison && (
        <section aria-live="polite" className="border-2 border-[#834DFB] bg-white p-5">
          {(() => {
            const comparison = compareLessonAudits(auditComparison.before, auditComparison.after)
            return (
              <>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#834DFB]">Latest saved lesson · re-audit</p>
                <h3 className="font-display mt-1 text-lg font-semibold text-[#1E1B4B]">{auditComparison.after.title}</h3>
                <p className="mt-1 text-xs text-[#4C477A]">
                  {comparison.resolvedIssueIds.length} issue(s) resolved · {comparison.remainingIssueIds.length} remaining · {comparison.newIssueIds.length} newly detected
                  {comparison.scoreChange === null ? '' : ` · score ${comparison.scoreChange > 0 ? '+' : ''}${comparison.scoreChange} points`}
                </p>
                {comparison.resolvedIssueIds.length > 0 && <p className="mt-2 text-xs font-semibold text-[#065F46]">Resolved: {comparison.resolvedIssueIds.join(', ')}</p>}
                {comparison.remainingIssueIds.length > 0 && <p className="mt-1 text-xs text-[#991B1B]">Still needs attention: {comparison.remainingIssueIds.join(', ')}</p>}
                {comparison.newIssueIds.length > 0 && <p className="mt-1 text-xs text-[#991B1B]">Newly detected: {comparison.newIssueIds.join(', ')}</p>}
                {comparison.resolvedIssueIds.length === 0 && comparison.remainingIssueIds.length === 0 && comparison.newIssueIds.length === 0 && <p className="mt-2 text-xs font-semibold text-[#065F46]">No structural issues remain in the latest audit.</p>}
              </>
            )
          })()}
        </section>
      )}

      {/* 10-Language Coverage Table */}
      <div>
        <h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Language Coverage Overview</h3>
        <div className="mt-3 overflow-x-auto border-2 border-[#1E1B4B]">
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-[#1E1B4B] bg-[#F5F3FF] font-extrabold uppercase text-[#1E1B4B]">
              <tr>
                <th className="p-3">Language</th>
                <th className="p-3">Total</th>
                <th className="p-3">Published</th>
                <th className="p-3">Draft</th>
                <th className="p-3">Needs Attention</th>
                <th className="p-3">Avg Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4CCF7]">
              {coverage.map((row) => (
                <tr key={row.languageCode} className="hover:bg-[#F9F8FF]">
                  <td className="p-3 font-bold text-[#1E1B4B]">{row.languageName}</td>
                  <td className="p-3 font-mono">{row.totalLessons}</td>
                  <td className="p-3 font-mono">{row.publishedLessons}</td>
                  <td className="p-3 font-mono">{row.draftLessons}</td>
                  <td className="p-3 font-mono">{row.incompleteTeachingCount}</td>
                  <td className="p-3 font-mono font-bold">
                    {row.avgStructuralScore === null ? '—' : `${row.avgStructuralScore}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exercise Distribution */}
      <div>
        <h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Exercise Type Distribution</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-5">
          {EXERCISE_TYPES.map((type) => (
            <div key={type} className="border-2 border-[#1E1B4B] bg-[#F5F3FF] p-3">
              <p className="text-[11px] font-extrabold uppercase text-[#4C477A]">{type.replace('_', ' ')}</p>
              <p className="mt-1 font-mono text-xl font-bold text-[#1E1B4B]">{exerciseCoverage.byType[type] ?? 0}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Lesson-Level Audit Filters & Table */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-[#1E1B4B]">Lesson-Level Audit ({filteredAudits.length})</h3>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <MagnifyingGlass size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#4C477A]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title…"
                className="border-2 border-[#1E1B4B] bg-white py-1.5 pl-8 pr-2.5 text-xs font-semibold text-[#1E1B4B]"
              />
            </div>
            <select value={filterLanguage} onChange={(e) => setFilterLanguage(e.target.value)} className="border-2 border-[#1E1B4B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E1B4B]">
              <option value="all">All languages</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.name}</option>
              ))}
            </select>
            <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="border-2 border-[#1E1B4B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E1B4B]">
              <option value="all">All levels</option>
              <option value="beginner">Beginner</option>
              <option value="elementary">Elementary</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as 'all' | 'published' | 'draft')} className="border-2 border-[#1E1B4B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E1B4B]">
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            <select value={filterSeverity} onChange={(e) => setFilterSeverity(e.target.value as 'all' | QualitySeverity)} className="border-2 border-[#1E1B4B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E1B4B]">
              <option value="all">All severities</option>
              <option value="Critical">Critical</option>
              <option value="Needs Improvement">Needs Improvement</option>
              <option value="Structurally Complete">Structurally Complete</option>
              <option value="Insufficient Data">Insufficient Data</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'severity' | 'score_asc' | 'score_desc')} className="border-2 border-[#1E1B4B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E1B4B]">
              <option value="severity">Sort: Severity</option>
              <option value="score_asc">Sort: Score (Low–High)</option>
              <option value="score_desc">Sort: Score (High–Low)</option>
            </select>
          </div>
        </div>

        {filteredAudits.length === 0 ? (
          <p className="mt-4 border-2 border-[#D4CCF7] bg-[#F5F3FF] p-5 text-sm text-[#4C477A]">
            No lessons match the selected filters.
          </p>
        ) : (
          <div className="mt-4 divide-y-2 divide-[#1E1B4B] border-2 border-[#1E1B4B]">
            {filteredAudits.slice(0, 25).map((audit) => (
              <div key={audit.lessonId} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 border border-[#1E1B4B] px-2 py-0.5 text-[11px] font-extrabold uppercase ${
                      audit.severity === 'Critical'
                        ? 'bg-[#FEF2F2] text-[#991B1B]'
                        : audit.severity === 'Needs Improvement'
                          ? 'bg-[#F0E100] text-[#1E1B4B]'
                          : audit.severity === 'Structurally Complete'
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : 'bg-[#F5F3FF] text-[#4C477A]'
                    }`}>
                      {audit.severity === 'Structurally Complete' ? <CheckCircle size={12} weight="fill" /> : <WarningCircle size={12} weight="fill" />}
                      {audit.severity}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#834DFB]">
                      {audit.languageCode.toUpperCase()} · {audit.level} · {audit.isPublished ? 'Published' : 'Draft'}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#1E1B4B]">
                      Score: {audit.score === null ? '—' : `${audit.score}%`}
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-[#1E1B4B]">{audit.title}</p>
                  {audit.failedChecks.length > 0 && (
                    <p className="mt-1 text-xs text-[#4C477A]">
                      Issues: {audit.failedChecks.map((c) => c.label).join(', ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onEditLesson(audit.lessonId)}
                  className="inline-flex items-center gap-1.5 border-2 border-[#1E1B4B] bg-white px-3 py-1.5 text-xs font-extrabold uppercase text-[#1E1B4B] hover:bg-[#834DFB] hover:text-white"
                >
                  <PencilSimple size={14} weight="bold" /> Edit
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
