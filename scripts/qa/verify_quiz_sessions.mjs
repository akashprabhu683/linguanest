import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const migration = await readFile(
  new URL('../../supabase/migrations/20261213160000_persist_quiz_sessions.sql', import.meta.url),
  'utf8',
)
const learningHub = await readFile(
  new URL('../../apps/web/src/components/LearningHub.tsx', import.meta.url),
  'utf8',
)
const history = await readFile(
  new URL('../../apps/web/src/components/QuizSessionHistory.tsx', import.meta.url),
  'utf8',
)

assert.match(migration, /create table public\.quiz_sessions/i)
assert.match(migration, /solved_questions integer not null/i)
assert.match(migration, /alter table public\.quiz_sessions enable row level security/i)
assert.match(migration, /using \(user_id = \(select auth\.uid\(\)\)\)/i)
assert.match(migration, /add column quiz_session_id uuid/i)
assert.match(migration, /add column active_quiz_session_id uuid/i)
assert.match(migration, /set status = 'abandoned'/i)
assert.match(migration, /score_percent=case/i)
assert.match(migration, /array_agg\(a\.is_correct order by a\.attempted_at, a\.id\)/i)
assert.match(migration, /qs\.status='in_progress'/i)
assert.match(migration, /lp\.active_quiz_session_id=qs\.id/i)
assert.match(migration, /grant execute on function public\.submit_lesson_exercise\(uuid,jsonb,uuid\) to authenticated/i)
assert.match(migration, /public\.submit_lesson_exercise\(p_exercise_id, p_answer, null::uuid\)/i)

assert.match(learningHub, /active_quiz_session_id\?: string \| null/)
assert.match(learningHub, /p_session_id: quizSessionId/)
assert.match(learningHub, /setQuizSessionCompleted\(true\)/)
assert.match(learningHub, /correctAnswers: Object\.values\(outcomes\)\.filter\(\(outcome\) => !outcome\.hadIncorrectAttempt\)\.length/)
assert.match(learningHub, /linguanest:quiz-session-updated/)
assert.match(learningHub, /<QuizSessionHistory languageCode=\{languageCode\} \/>/)

assert.match(history, /\.from\('quiz_sessions'\)/)
assert.match(history, /\.eq\('language_code', languageCode\)/)
assert.match(history, /\.limit\(8\)/)
assert.match(history, /session\.score_percent/)
assert.match(history, /session\.solved_questions/)
assert.match(history, /first-try/)
assert.match(history, /linguanest:quiz-session-updated/)

console.log('PASS: quiz sessions are user-scoped, server-scored, linked to answer attempts, and displayed in learner history')
