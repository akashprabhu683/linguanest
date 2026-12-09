export type SearchableCurriculumLesson = {
  title: string
  summary?: string | null
}

function normalize(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase().trim()
}

export function curriculumSearchMatches(query: string, fields: Array<string | null | undefined>): boolean {
  const term = normalize(query)
  if (!term) return false
  return fields.some(field => typeof field === 'string' && normalize(field).includes(term))
}

export function filterCurriculumLessons<T extends SearchableCurriculumLesson>(
  lessons: T[],
  query: string,
): T[] {
  const term = normalize(query)
  if (!term) return lessons
  return lessons.filter(lesson =>
    normalize(lesson.title).includes(term) || normalize(lesson.summary ?? '').includes(term),
  )
}
