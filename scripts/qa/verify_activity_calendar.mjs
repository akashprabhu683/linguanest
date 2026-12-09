import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const helperUrl = pathToFileURL(path.join(root, 'apps/web/src/lib/learningInsights.ts')).href
const { buildActivityCalendar } = await import(helperUrl)

const lessons = {
  'fr-lesson': { id: 'fr-lesson', title: 'French greetings', language_code: 'fr' },
  'en-lesson': { id: 'en-lesson', title: 'English basics', language_code: 'en' },
}
const exercises = {
  'fr-exercise': { id: 'fr-exercise', lesson_id: 'fr-lesson', exercise_type: 'multiple_choice', prompt: 'Choose bonjour' },
  'en-exercise': { id: 'en-exercise', lesson_id: 'en-lesson', exercise_type: 'fill_blank', prompt: 'Complete hello' },
}
const attempts = [
  { exercise_id: 'fr-exercise', is_correct: true, created_at: '2026-12-09T01:00:00.000Z' },
  { exercise_id: 'fr-exercise', is_correct: false, created_at: '2026-12-09T13:00:00.000Z' },
  { exercise_id: 'en-exercise', is_correct: true, created_at: '2026-12-09T13:00:00.000Z' },
  { exercise_id: 'fr-exercise', is_correct: true, created_at: '2026-05-01T10:00:00.000Z' },
]
const progress = [
  { lesson_id: 'fr-lesson', completed: true, completed_at: '2026-12-09T15:00:00.000Z' },
  { lesson_id: 'en-lesson', completed: true, completed_at: '2026-12-09T15:00:00.000Z' },
  { lesson_id: 'fr-lesson', completed: false, completed_at: null },
]

const calendar = buildActivityCalendar({
  languageCode: 'fr',
  attempts,
  lessonProgress: progress,
  exercisesById: exercises,
  lessonsById: lessons,
  timeZone: 'America/Los_Angeles',
  referenceDate: new Date('2026-12-09T20:00:00.000Z'),
})

assert.equal(calendar.endDate, '2026-12-09', 'End date should use the selected local time zone')
assert.ok(calendar.days.length >= 176 && calendar.days.length <= 182, 'Calendar should cover the trailing 26-week window')
assert.equal(calendar.days[0].date, calendar.startDate)
assert.equal(new Date(calendar.startDate + 'T12:00:00Z').getUTCDay(), 1, 'Calendar should start on Monday')
assert.equal(calendar.activeDays, 2, 'Only two local dates contain French activity in the date range')
assert.equal(calendar.totalActivities, 3, 'Only in-range French attempts and completed lessons should count')
const localDec8 = calendar.days.find(day => day.date === '2026-12-08')
const localDec9 = calendar.days.find(day => day.date === '2026-12-09')
assert.equal(localDec8?.attempts, 1, 'UTC timestamp should be assigned to the correct local day')
assert.equal(localDec9?.attempts, 1)
assert.equal(localDec9?.lessonsCompleted, 1)
assert.equal(localDec9?.activityCount, 2)
assert.equal(localDec9?.events.length, 2)
assert.equal(calendar.days.find(day => day.date === '2026-05-01')?.attempts ?? 0, 0, 'Out-of-window activity should be excluded')

const component = await readFile(path.join(root, 'apps/web/src/components/LearningInsights.tsx'), 'utf8')
assert.match(component, /Learning activity calendar/)
assert.match(component, /26-week view/)
assert.match(component, /selectedActivityDay\.events\.map/)
assert.match(component, /timeZone: Intl\.DateTimeFormat/)
assert.match(component, /exercise attempts/)
assert.match(component, /lessons completed/)

console.log('Learner activity calendar: 13 course-filtering, timezone, range, aggregation, and UI checks passed.')
