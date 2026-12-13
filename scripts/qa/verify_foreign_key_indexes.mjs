import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const migration = await readFile(
  path.join(root, 'supabase/migrations/20261213210000_index_uncovered_foreign_keys.sql'),
  'utf8',
)
const normalized = migration.toLowerCase().replace(/\\s+/g, ' ')

const expected = [
  ['lesson_issue_reports', 'language_code'],
  ['lesson_issue_reports', 'lesson_id'],
  ['quiz_sessions', 'language_code'],
]

for (const [table, column] of expected) {
  const statement = `create index if not exists ${table}_${column}_idx on public.${table} (${column})`
  assert.ok(normalized.includes(statement), `Missing idempotent index for ${table}.${column}`)
}

assert.equal((normalized.match(/create index if not exists/g) ?? []).length, 3)
assert.equal((normalized.match(/create index /g) ?? []).length, 3)

console.log('PASS: all three advisor-identified foreign keys have idempotent covering indexes')
