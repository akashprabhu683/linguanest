import type { TeachingExample, TeachingSection } from '../components/LessonContentRenderer'

export type ContentValidationExercise = {
  exercise_type: string
  prompt: string
  options: string[]
  expected_answer: string
}

export type ContentValidationIssue = {
  id: string
  location: string
  message: string
}

export type LessonContentValidation = {
  valid: boolean
  issues: ContentValidationIssue[]
  checkedSections: number
  checkedExercises: number
}

/** Checks renderer-compatible structure and exercise answer shape; it does not assess linguistic correctness. */
export function validateLessonContentStructure(params: {
  sections: TeachingSection[]
  exercises: ContentValidationExercise[]
}): LessonContentValidation {
  const issues: ContentValidationIssue[] = []
  const add = (id: string, location: string, message: string) => issues.push({ id, location, message })
  const knownSectionTypes = new Set(['text', 'rule', 'vocabulary', 'table', 'steps', 'callout', 'mistake'])
  const knownExerciseTypes = new Set(['multiple_choice', 'fill_blank', 'listening', 'matching', 'sentence_order'])

  params.sections.forEach((section, index) => {
    const location = `Teaching block ${index + 1}`
    if (!section || typeof section !== 'object') {
      add('section-shape', location, 'Teaching block data must be an object.')
      return
    }
    const type = section.type ?? 'text'
    if (typeof section.heading !== 'string' || !section.heading.trim()) add('section-heading', location, 'Add a heading.')
    if (!knownSectionTypes.has(type)) add('section-type', location, 'Choose a supported teaching block type.')

    if (type === 'table') {
      const columns = Array.isArray(section.columns) ? section.columns : []
      const rows = Array.isArray(section.rows) ? section.rows : []
      if (columns.length < 2 || columns.some((cell) => typeof cell !== 'string' || !cell.trim())) {
        add('table-columns', location, 'Add at least two non-empty column headings.')
      }
      if (rows.length === 0) add('table-rows', location, 'Add at least one table row.')
      rows.forEach((row, rowIndex) => {
        if (!Array.isArray(row) || row.length !== columns.length || row.some((cell) => typeof cell !== 'string' || !cell.trim())) {
          add('table-row-shape', location, `Row ${rowIndex + 1} must have one non-empty cell for every column.`)
        }
      })
    } else if (type === 'steps') {
      const items = Array.isArray(section.items) ? section.items : []
      if (items.length === 0 || items.some((item) => typeof item === 'string' ? !item.trim() : !item || typeof item.title !== 'string' || !item.title.trim())) {
        add('steps-items', location, 'Add at least one non-empty step.')
      }
    } else {
      const hasBody = Boolean((typeof section.body === 'string' && section.body.trim()) || (typeof section.note === 'string' && section.note.trim()))
      const examples = Array.isArray(section.examples) ? section.examples : []
      if (!hasBody && examples.length === 0) {
        add('section-content', location, 'Add an explanation, key note, or example.')
      }
    }

    const examples: TeachingExample[] = Array.isArray(section.examples) ? section.examples : []
    examples.forEach((example, exampleIndex) => {
      const target = typeof example === 'string' ? example : example && typeof example === 'object' && typeof example.target === 'string' ? example.target : ''
      const translation = typeof example === 'string' ? '' : example && typeof example === 'object' && typeof example.translation === 'string' ? example.translation : ''
      if (!target.trim()) add('example-target', location, `Example ${exampleIndex + 1} needs target-language text.`)
      if (typeof example !== 'string' && !translation.trim()) {
        add('example-translation', location, `Example ${exampleIndex + 1} needs a meaning or translation.`)
      }
    })
  })

  params.exercises.forEach((exercise, index) => {
    const location = `Exercise ${index + 1}`
    if (!exercise || typeof exercise !== 'object') {
      add('exercise-shape', location, 'Exercise data must be an object.')
      return
    }
    const type = typeof exercise.exercise_type === 'string' ? exercise.exercise_type : ''
    const options = Array.isArray(exercise.options) ? exercise.options.filter((option): option is string => typeof option === 'string') : []
    const nonEmptyOptions = options.map((option) => option.trim()).filter(Boolean)
    const prompt = typeof exercise.prompt === 'string' ? exercise.prompt : ''
    const answer = typeof exercise.expected_answer === 'string' ? exercise.expected_answer.trim() : ''

    if (!knownExerciseTypes.has(type)) add('exercise-type', location, 'Choose a supported exercise type.')
    if (!prompt.trim()) add('exercise-prompt', location, 'Add a question prompt.')
    if (!answer) add('exercise-answer', location, 'Add the expected answer.')

    if (type === 'multiple_choice' || type === 'listening') {
      if (nonEmptyOptions.length < 2) add('choice-options', location, 'Add at least two non-empty answer choices.')
      if (answer && !nonEmptyOptions.includes(answer)) {
        add('choice-answer', location, 'The expected answer must exactly match one of the answer choices.')
      }
    }

    if (type === 'matching') {
      const pairs = options.map((option) => {
        const separator = option.indexOf('::')
        return separator < 0 ? null : [option.slice(0, separator).trim(), option.slice(separator + 2).trim()] as const
      })
      if (pairs.length < 2 || pairs.some((pair) => !pair || !pair[0] || !pair[1])) {
        add('matching-pairs', location, 'Add at least two complete pairs using “item :: meaning”.')
      }
      if (answer) {
        try {
          const parsed: unknown = JSON.parse(answer)
          const isObject = Boolean(parsed) && typeof parsed === 'object' && !Array.isArray(parsed)
          const record = isObject ? parsed as Record<string, unknown> : {}
          const valid = isObject && pairs.length > 0
            && Object.keys(record).length === pairs.length
            && pairs.every((pair) => Boolean(pair) && record[pair![0]] === pair![1])
          if (!valid) add('matching-answer', location, 'The JSON answer must map every pair item to its exact meaning.')
        } catch {
          add('matching-answer-json', location, 'Enter the matching answer as a valid JSON object.')
        }
      }
    }

    if (type === 'sentence_order') {
      if (nonEmptyOptions.length < 2) add('sentence-tokens', location, 'Add at least two non-empty sentence tokens.')
      if (answer) {
        try {
          const parsed: unknown = JSON.parse(answer)
          const expected = [...nonEmptyOptions].sort()
          const actual = Array.isArray(parsed) && parsed.every((token) => typeof token === 'string')
            ? [...parsed].sort()
            : []
          if (!Array.isArray(parsed) || actual.length !== expected.length
            || actual.some((token, tokenIndex) => token !== expected[tokenIndex])) {
            add('sentence-answer', location, 'The JSON array must contain every sentence token exactly once.')
          }
        } catch {
          add('sentence-answer-json', location, 'Enter the sentence answer as a valid JSON array.')
        }
      }
    }
  })

  return {
    valid: issues.length === 0,
    issues,
    checkedSections: params.sections.length,
    checkedExercises: params.exercises.length,
  }
}
