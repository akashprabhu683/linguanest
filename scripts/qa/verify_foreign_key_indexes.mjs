import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const migration = await readFile(
  path.join(root, 'supabase/migrations/20261213210000_index_uncovered_foreign_keys.sql'),
  'utf8',
)

const expected = [
  ['lesson_issue_reports', 'language_code'],
  ['lesson_issue_reports', 'lesson_id'],
  ['quiz_sessions', 'language_code'],
]

for (const [table, column] of expected) {
  const statement = new RegExp(
    `create\\s+index\\s+if\\s+not\\s+exists\\s+${table}_${column}_idx\\s+on\\s+public\\.${table}\\s*\\(\\s*${column}\\s*\\)`,
    'i',
  )
  assert.match(migration, statement, `Missing idempotent index for ${table}.${column}`)
}

assert.equal((migration.match(/create\\s+index/gi) ?? []).length, 0, 'All index creation must be guarded with IF NOT EXISTS')
assert.equal((migration.match(/create\\s+index\\s+if\\s+not\\s+exists/gi) ?? []).length, 3)

console.log('PASS: all three advisor-identified foreign keys have idempotent covering indexes')
