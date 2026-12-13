export const SUPPORTED_LANGUAGES: { code: string; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'es', name: 'Spanish' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ta', name: 'Tamil' },
  { code: 'hi', name: 'Hindi' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ar', name: 'Arabic' },
]

export const CURRICULUM_STAGES = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1'] as const

export const EXERCISE_TYPES = [
  'multiple_choice',
  'fill_blank',
  'listening',
  'matching',
  'sentence_order',
] as const

export type AuditExercise = {
  id?: string
  exercise_type: string
  prompt: string
}

export type AuditLessonInput = {
  id?: string
  language_code: string
  category_code: string
  level: string
  stage_code?: string | null
  module_id?: string | null
  title: string
  summary: string
  is_published: boolean
  content: Record<string, unknown> | null | undefined
  exercises: AuditExercise[]
}

export type QualitySeverity =
  | 'Critical'
  | 'Needs Improvement'
  | 'Structurally Complete'
  | 'Insufficient Data'

export type QualityCheckResult = {
  checkId: string
  label: string
  passed: boolean
  severity: 'critical' | 'warning' | 'info'
  weight: number
  earned: number
  reason: string
}

export type LessonAuditResult = {
  lessonId: string
  title: string
  languageCode: string
  categoryCode: string
  level: string
  stageCode: string
  isPublished: boolean
  score: number | null
  severity: QualitySeverity
  checks: QualityCheckResult[]
  failedChecks: QualityCheckResult[]
  hasMalformedBlocks: boolean
  hasDuplicateContent: boolean
  hasRepetitiveExercises: boolean
}

export type LanguageCoverageSummary = {
  languageCode: string
  languageName: string
  totalLessons: number
  publishedLessons: number
  draftLessons: number
  incompleteTeachingCount: number
  avgStructuralScore: number | null
  stageCounts: Record<string, number>
}

export type ExerciseCoverageSummary = {
  totalExercises: number
  byType: Record<string, number>
  underrepresentedTypes: string[]
  lessonsWithoutExercises: number
  lessonsWithRepetitiveExercises: number
}

export type AdminRecommendation = {
  id: string
  priority: 'high' | 'medium' | 'low'
  title: string
  reason: string
  targetType: 'lesson' | 'language' | 'exercise' | 'content'
}

function extractSections(content: Record<string, unknown> | null | undefined): Record<string, unknown>[] {
  if (!content || typeof content !== 'object') return []
  const raw = (content as { sections?: unknown; blocks?: unknown }).sections ??
    (content as { blocks?: unknown }).blocks
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
}

function isSectionValid(section: Record<string, unknown>): boolean {
  const heading = typeof section.heading === 'string' ? section.heading.trim() : ''
  const title = typeof section.title === 'string' ? section.title.trim() : ''
  const body = typeof section.body === 'string' ? section.body.trim() : ''
  const text = typeof section.text === 'string' ? section.text.trim() : ''
  const examples = Array.isArray(section.examples) ? section.examples : []
  const items = Array.isArray(section.items) ? section.items : []
  return Boolean(heading || title || body || text || examples.length > 0 || items.length > 0)
}

export function auditLessonQuality(lesson: AuditLessonInput): LessonAuditResult {
  const sections = extractSections(lesson.content)
  const exercises = Array.isArray(lesson.exercises) ? lesson.exercises : []
  const summaryText = (lesson.summary ?? '').trim()
  const stageCode = lesson.stage_code?.trim() || lesson.level || 'Unassigned'

  // Insufficient data: no teaching content and no exercises at all
  if (sections.length === 0 && exercises.length === 0 && summaryText.length === 0) {
    return {
      lessonId: lesson.id ?? lesson.title,
      title: lesson.title || 'Untitled lesson',
      languageCode: lesson.language_code,
      categoryCode: lesson.category_code,
      level: lesson.level,
      stageCode,
      isPublished: lesson.is_published,
      score: null,
      severity: 'Insufficient Data',
      checks: [],
      failedChecks: [],
      hasMalformedBlocks: false,
      hasDuplicateContent: false,
      hasRepetitiveExercises: false,
    }
  }

  const malformedCount = sections.filter((s) => !isSectionValid(s)).length
  const hasMalformedBlocks = malformedCount > 0

  const hasExplanatoryBody = sections.some((s) => {
    const body = typeof s.body === 'string' ? s.body.trim() : ''
    const text = typeof s.text === 'string' ? s.text.trim() : ''
    return body.length >= 15 || text.length >= 15
  })

  const promptList = exercises.map((e) => (e.prompt ?? '').trim().toLowerCase()).filter(Boolean)
  const uniquePrompts = new Set(promptList)
  const headingList = sections
    .map((s) => (typeof s.heading === 'string' ? s.heading.trim().toLowerCase() : ''))
    .filter(Boolean)
  const uniqueHeadings = new Set(headingList)
  const hasDuplicateContent =
    uniquePrompts.size < promptList.length || uniqueHeadings.size < headingList.length

  const exerciseTypesSet = new Set(exercises.map((e) => e.exercise_type))
  const hasRepetitiveExercises = exercises.length >= 3 && exerciseTypesSet.size === 1

  const checks: QualityCheckResult[] = []
  const addCheck = (
    checkId: string,
    label: string,
    passed: boolean,
    severity: 'critical' | 'warning' | 'info',
    weight: number,
    reason: string,
  ) => {
    checks.push({
      checkId,
      label,
      passed,
      severity,
      weight,
      earned: passed ? weight : 0,
      reason,
    })
  }

  addCheck(
    'summary_present',
    'Lesson description / objective',
    summaryText.length >= 10,
    'warning',
    15,
    summaryText.length >= 10
      ? 'Lesson has a clear description.'
      : 'Missing or too short lesson description (under 10 characters).',
  )

  addCheck(
    'teaching_blocks_present',
    'Teaching content blocks',
    sections.length > 0,
    'critical',
    20,
    sections.length > 0
      ? `${sections.length} teaching block(s) present.`
      : 'No teaching content blocks found.',
  )

  addCheck(
    'teaching_blocks_valid',
    'Valid non-empty teaching blocks',
    sections.length > 0 && !hasMalformedBlocks,
    'critical',
    15,
    hasMalformedBlocks
      ? `${malformedCount} empty or malformed teaching block(s) detected.`
      : sections.length > 0
        ? 'All teaching blocks are well-formed.'
        : 'Cannot validate blocks because none exist.',
  )

  addCheck(
    'teaching_explanations',
    'Meaningful teaching explanations',
    hasExplanatoryBody,
    'warning',
    15,
    hasExplanatoryBody
      ? 'Includes explanatory teaching text.'
      : 'Missing explanatory text (>= 15 characters) in teaching blocks.',
  )

  addCheck(
    'minimum_exercise_count',
    'At least five practice questions',
    exercises.length >= 5,
    'warning',
    10,
    exercises.length >= 5
      ? `${exercises.length} practice questions provide a fuller lesson assessment.`
      : `Only ${exercises.length} practice question(s); aim for at least 5 to give learners enough practice.`,
  )

  addCheck(
    'exercises_present',
    'Exercises present',
    exercises.length >= 1,
    'critical',
    20,
    exercises.length >= 1
      ? `${exercises.length} exercise(s) attached.`
      : 'Lesson has 0 exercises.',
  )

  addCheck(
    'no_duplicate_content',
    'No duplicate prompts or headings',
    !hasDuplicateContent,
    'warning',
    15,
    hasDuplicateContent
      ? 'Duplicate exercise prompts or section headings detected.'
      : 'All prompts and headings are unique.',
  )

  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0)
  const totalEarned = checks.reduce((sum, c) => sum + c.earned, 0)
  const score = totalWeight > 0 ? Math.round((totalEarned / totalWeight) * 100) : null
  const failedChecks = checks.filter((c) => !c.passed)
  const hasCriticalFailure = failedChecks.some((c) => c.severity === 'critical')

  let severity: QualitySeverity = 'Structurally Complete'
  if (score === null) {
    severity = 'Insufficient Data'
  } else if (hasCriticalFailure || score < 50) {
    severity = 'Critical'
  } else if (failedChecks.length > 0 || score < 85) {
    severity = 'Needs Improvement'
  }

  return {
    lessonId: lesson.id ?? lesson.title,
    title: lesson.title || 'Untitled lesson',
    languageCode: lesson.language_code,
    categoryCode: lesson.category_code,
    level: lesson.level,
    stageCode,
    isPublished: lesson.is_published,
    score,
    severity,
    checks,
    failedChecks,
    hasMalformedBlocks,
    hasDuplicateContent,
    hasRepetitiveExercises,
  }
}

export function computeCurriculumCoverage(
  lessons: AuditLessonInput[],
  audits: LessonAuditResult[],
  languages: { code: string; name: string }[] = SUPPORTED_LANGUAGES,
): LanguageCoverageSummary[] {
  const auditById = new Map<string, LessonAuditResult>()
  for (const a of audits) auditById.set(a.lessonId, a)

  return languages.map((lang) => {
    const langLessons = lessons.filter((l) => l.language_code === lang.code)
    const publishedLessons = langLessons.filter((l) => l.is_published).length
    const draftLessons = langLessons.length - publishedLessons

    const langAudits = langLessons
      .map((l) => auditById.get(l.id ?? l.title))
      .filter((a): a is LessonAuditResult => Boolean(a))

    const incompleteTeachingCount = langAudits.filter(
      (a) => a.severity === 'Critical' || a.severity === 'Needs Improvement',
    ).length

    const scored = langAudits.filter((a) => a.score !== null).map((a) => a.score as number)
    const avgStructuralScore =
      scored.length > 0 ? Math.round(scored.reduce((s, v) => s + v, 0) / scored.length) : null

    const stageCounts: Record<string, number> = {}
    for (const stage of CURRICULUM_STAGES) stageCounts[stage] = 0
    for (const l of langLessons) {
      const st = l.stage_code?.trim() || l.level || 'Unassigned'
      stageCounts[st] = (stageCounts[st] ?? 0) + 1
    }

    return {
      languageCode: lang.code,
      languageName: lang.name,
      totalLessons: langLessons.length,
      publishedLessons,
      draftLessons,
      incompleteTeachingCount,
      avgStructuralScore,
      stageCounts,
    }
  })
}

export function analyzeExerciseCoverage(lessons: AuditLessonInput[]): ExerciseCoverageSummary {
  const byType: Record<string, number> = {}
  for (const type of EXERCISE_TYPES) byType[type] = 0

  let totalExercises = 0
  let lessonsWithoutExercises = 0
  let lessonsWithRepetitiveExercises = 0

  for (const lesson of lessons) {
    const exs = Array.isArray(lesson.exercises) ? lesson.exercises : []
    if (exs.length === 0) lessonsWithoutExercises += 1
    const types = new Set(exs.map((e) => e.exercise_type))
    if (exs.length >= 3 && types.size === 1) lessonsWithRepetitiveExercises += 1

    for (const ex of exs) {
      totalExercises += 1
      byType[ex.exercise_type] = (byType[ex.exercise_type] ?? 0) + 1
    }
  }

  const avgPerType = totalExercises / EXERCISE_TYPES.length
  const underrepresentedTypes = EXERCISE_TYPES.filter(
    (t) => totalExercises > 0 && byType[t] < Math.max(1, Math.floor(avgPerType * 0.4)),
  )

  return {
    totalExercises,
    byType,
    underrepresentedTypes,
    lessonsWithoutExercises,
    lessonsWithRepetitiveExercises,
  }
}

export function generateAdminRecommendations(
  audits: LessonAuditResult[],
  coverage: LanguageCoverageSummary[],
  exerciseCoverage: ExerciseCoverageSummary,
): AdminRecommendation[] {
  const recs: AdminRecommendation[] = []

  const criticalLessons = audits.filter((a) => a.severity === 'Critical')
  if (criticalLessons.length > 0) {
    recs.push({
      id: 'fix-critical-lessons',
      priority: 'high',
      title: `Fix ${criticalLessons.length} critical lesson(s) first`,
      reason: `Detected lessons missing exercises or valid teaching blocks (e.g., "${criticalLessons[0].title}").`,
      targetType: 'lesson',
    })
  }

  const weakLanguages = coverage
    .filter((c) => c.totalLessons > 0 && c.incompleteTeachingCount > 0)
    .sort((a, b) => b.incompleteTeachingCount - a.incompleteTeachingCount)
  if (weakLanguages.length > 0) {
    const top = weakLanguages[0]
    recs.push({
      id: 'address-language-gaps',
      priority: 'high',
      title: `Address structural gaps in ${top.languageName}`,
      reason: `${top.incompleteTeachingCount} of ${top.totalLessons} lessons in ${top.languageName} need structural improvements.`,
      targetType: 'language',
    })
  }

  if (exerciseCoverage.underrepresentedTypes.length > 0) {
    recs.push({
      id: 'balance-exercise-types',
      priority: 'medium',
      title: `Expand underrepresented exercise types`,
      reason: `Low coverage detected for: ${exerciseCoverage.underrepresentedTypes.map((t) => t.replace('_', ' ')).join(', ')}.`,
      targetType: 'exercise',
    })
  }

  const malformedCount = audits.filter((a) => a.hasMalformedBlocks).length
  if (malformedCount > 0) {
    recs.push({
      id: 'repair-malformed-blocks',
      priority: 'medium',
      title: `Repair ${malformedCount} lesson(s) with malformed teaching blocks`,
      reason: `Empty or invalid teaching sections were found during structural validation.`,
      targetType: 'content',
    })
  }

  return recs
}
