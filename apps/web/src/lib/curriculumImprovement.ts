import type { LessonAuditResult, QualitySeverity } from './curriculumQuality'

export type ImprovementQueueIssue = {
  checkId: string
  label: string
  severity: 'critical' | 'warning' | 'info'
  reason: string
}

export type ImprovementQueueItem = {
  lessonId: string
  title: string
  languageCode: string
  level: string
  severity: QualitySeverity
  score: number | null
  issues: ImprovementQueueIssue[]
}

const severityRank: Record<QualitySeverity, number> = {
  Critical: 0,
  'Needs Improvement': 1,
  'Insufficient Data': 2,
  'Structurally Complete': 3,
}

/** Creates a deterministic, actionable queue from the latest structural audit. */
export function buildImprovementQueue(audits: LessonAuditResult[]): ImprovementQueueItem[] {
  return audits
    .filter((audit) => audit.severity !== 'Structurally Complete')
    .map((audit) => ({
      lessonId: audit.lessonId,
      title: audit.title,
      languageCode: audit.languageCode,
      level: audit.level,
      severity: audit.severity,
      score: audit.score,
      issues: audit.failedChecks.map((check) => ({
        checkId: check.checkId,
        label: check.label,
        severity: check.severity,
        reason: check.reason,
      })).concat(audit.severity === 'Insufficient Data'
        ? [{
            checkId: 'insufficient_data',
            label: 'Insufficient audit data',
            severity: 'info' as const,
            reason: 'This lesson has no usable description, teaching blocks, or exercises. Add content before structural quality can be assessed.',
          }]
        : []),
    }))
    .sort((a, b) => {
      const severityDifference = severityRank[a.severity] - severityRank[b.severity]
      if (severityDifference !== 0) return severityDifference
      return (a.score ?? -1) - (b.score ?? -1)
    })
}

/** Compares two in-memory audit snapshots; it does not persist workflow state. */
export function compareLessonAudits(
  before: LessonAuditResult,
  after: LessonAuditResult,
): {
  resolvedIssueIds: string[]
  remainingIssueIds: string[]
  newIssueIds: string[]
  scoreChange: number | null
} {
  const beforeIds = new Set(before.failedChecks.map((check) => check.checkId))
  const afterIds = new Set(after.failedChecks.map((check) => check.checkId))
  return {
    resolvedIssueIds: [...beforeIds].filter((id) => !afterIds.has(id)),
    remainingIssueIds: [...afterIds].filter((id) => beforeIds.has(id)),
    newIssueIds: [...afterIds].filter((id) => !beforeIds.has(id)),
    scoreChange: before.score === null || after.score === null ? null : after.score - before.score,
  }
}
