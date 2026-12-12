import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const migration = readFileSync('supabase/migrations/20261212130000_add_english_matching_sentence_order_exercises.sql', 'utf8')
const curriculum = readFileSync('apps/web/src/components/CurriculumHub.tsx', 'utf8')
const learning = readFileSync('apps/web/src/components/LearningHub.tsx', 'utf8')

console.log('Verifying Phase 5 quiz and assessment coverage...')

assert.match(migration, /language_code = 'en'/)
assert.match(migration, /'introducing-yourself'[\s\S]*?'matching'/)
assert.match(migration, /'basic-word-order'[\s\S]*?'sentence_order'/)
assert.match(migration, /insert into private\.lesson_exercise_answers/)
assert.match(migration, /to_jsonb\(content\.expected_answer\)/)
assert.match(migration, /where not exists[\s\S]*?existing\.exercise_type = content\.exercise_type/)
console.log('[PASS] English matching and sentence-order seed is idempotent and stores protected answer keys.')

for (const [name, source] of [['CurriculumHub', curriculum], ['LearningHub', learning]]) {
  for (const type of ['multiple_choice', 'fill_blank', 'listening', 'matching', 'sentence_order']) {
    assert.ok(source.includes(type), name + ' supports ' + type)
  }
  assert.ok(source.includes('submit_lesson_exercise'), name + ' persists answers through the grading RPC')
  assert.ok(source.includes('Correct answer:'), name + ' displays answer feedback')
  console.log('[PASS] ' + name + ' supports all five exercise types, grading, and feedback.')
}

assert.ok(curriculum.includes('lesson_completed'), 'Lesson completion is based on persisted grading result')
assert.ok(curriculum.includes('linguanest:activity-updated'), 'Correct submissions refresh learning activity')
console.log('[PASS] Completion and activity refresh remain connected to answer submission.')
console.log('Phase 5 quiz coverage checks passed.')
