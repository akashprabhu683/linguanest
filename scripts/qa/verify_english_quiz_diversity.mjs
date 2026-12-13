import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const migrationPath = path.join(
  root,
  'supabase/migrations/20261213200000_expand_english_quiz_format_coverage.sql',
)
const sql = await readFile(migrationPath, 'utf8')

const expectedTargets = [
  'everyday-objects',
  'greetings-and-goodbyes',
  'subject-pronouns',
  'asking-simple-questions',
  'making-negative-sentences',
  'making-plans',
]

for (const slug of expectedTargets) {
  assert.ok(sql.includes(`'${slug}'`), `Missing English lesson target: ${slug}`)
}

assert.equal((sql.match(/'matching'/g) ?? []).length, 3, 'Expected three matching exercises')
assert.equal((sql.match(/'sentence_order'/g) ?? []).length, 3, 'Expected three sentence-order exercises')
assert.match(sql, /l\.language_code = 'en'/, 'Only the default English course may be modified')
assert.match(sql, /l\.is_published = true/, 'Only published lessons may be modified')
assert.match(sql, /where not exists\s*\(/, 'Migration must be idempotent')
assert.match(sql, /private\.lesson_exercise_answers/, 'Answer keys must remain in the private schema')
assert.match(sql, /returning id, lesson_id/, 'Answer keys must link to newly inserted exercises')
assert.match(sql, /expected_answer, explanation/, 'Every new exercise must have an answer and explanation')

console.log('PASS: English quiz diversity migration targets six lessons, adds three of each format, and keeps answer keys private')
