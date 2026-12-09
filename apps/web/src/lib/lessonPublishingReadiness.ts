export type ReadinessExercise = {
  prompt: string
  expectedAnswerConfigured: boolean
}
export type LessonReadinessInput = {
  title: string
  summary: string
  teachingHeadings: string[]
  exercises: ReadinessExercise[]
}
export type ReadinessCheck = {
  id: string
  label: string
  passed: boolean
  detail: string
}
export type LessonReadiness = {
  ready: boolean
  checks: ReadinessCheck[]
  failedCount: number
}
/** Structural preflight only. This never grades answers or claims linguistic correctness. */
export function assessLessonReadiness(input: LessonReadinessInput): LessonReadiness {
  const checks: ReadinessCheck[] = [
    { id: 'title', label: 'Lesson title', passed: Boolean(input.title.trim()), detail: input.title.trim() ? 'Title provided.' : 'Add a lesson title.' },
    { id: 'summary', label: 'Lesson description', passed: input.summary.trim().length >= 10, detail: input.summary.trim().length >= 10 ? 'Description provided.' : 'Add a description of at least 10 characters.' },
    { id: 'teaching', label: 'Teaching content', passed: input.teachingHeadings.length > 0 && input.teachingHeadings.every((heading) => Boolean(heading.trim())), detail: input.teachingHeadings.length === 0 ? 'Add at least one teaching block.' : input.teachingHeadings.some((heading) => !heading.trim()) ? 'Every teaching block needs a heading.' : 'Teaching block headings are present.' },
    { id: 'prompts', label: 'Exercise prompts', passed: input.exercises.length > 0 && input.exercises.every((exercise) => Boolean(exercise.prompt.trim())), detail: input.exercises.length === 0 ? 'Add at least one exercise.' : input.exercises.some((exercise) => !exercise.prompt.trim()) ? 'Every exercise needs a prompt.' : 'Exercise prompts are present.' },
    { id: 'answer-keys', label: 'Answer keys configured', passed: input.exercises.length > 0 && input.exercises.every((exercise) => exercise.expectedAnswerConfigured), detail: input.exercises.length === 0 ? 'No exercises to validate.' : input.exercises.some((exercise) => !exercise.expectedAnswerConfigured) ? 'One or more exercises have no configured answer key.' : 'Answer-key fields are configured; correctness is not assessed.' },
  ]
  const failedCount = checks.filter((check) => !check.passed).length
  return { ready: failedCount === 0, checks, failedCount }
}
