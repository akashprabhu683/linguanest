export const LESSON_ISSUE_TYPES = [
  { value: 'incorrect_translation', label: 'Incorrect translation' },
  { value: 'unclear_explanation', label: 'Unclear explanation' },
  { value: 'broken_audio', label: 'Broken or missing audio' },
  { value: 'confusing_exercise', label: 'Confusing exercise' },
  { value: 'other', label: 'Other issue' },
] as const

export const LESSON_ISSUE_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'reviewing', label: 'Under review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Closed' },
] as const

export type LessonIssueType = (typeof LESSON_ISSUE_TYPES)[number]['value']
export type LessonIssueStatus = (typeof LESSON_ISSUE_STATUSES)[number]['value']

export function validateLessonIssueDetails(details: string): string | null {
  const normalized = details.trim()
  if (normalized.length < 15) return 'Describe the issue in at least 15 characters.'
  if (normalized.length > 1200) return 'Keep the description under 1,200 characters.'
  return null
}

export function normalizeLessonIssueContext(context: string): string | null {
  const normalized = context.trim()
  return normalized ? normalized.slice(0, 300) : null
}

export function lessonIssueTypeLabel(value: string): string {
  return LESSON_ISSUE_TYPES.find((item) => item.value === value)?.label ?? 'Other issue'
}

export function lessonIssueStatusLabel(value: string): string {
  return LESSON_ISSUE_STATUSES.find((item) => item.value === value)?.label ?? 'Unknown status'
}
