import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const migration = readFileSync(
  'supabase/migrations/20261212090000_allow_default_english_vocabulary.sql',
  'utf8',
)
const vocabularyHub = readFileSync(
  'apps/web/src/components/VocabularyHub.tsx',
  'utf8',
)

assert.match(migration, /language_code\s*=\s*'en'\s+or\s+exists/i,
  'Published English vocabulary must be readable without an enrolment row')
assert.match(migration, /v_language_code\s*<>\s*'en'\s+and\s+not\s+exists/i,
  'Only non-English vocabulary reviews should require an active enrolment')
assert.match(migration, /auth\.uid\(\)/,
  'Vocabulary review must require an authenticated learner')
assert.match(migration, /where\s+vi\.id\s*=\s*p_vocabulary_item_id\s+and\s+vi\.is_published\s*=\s*true/i,
  'Learners must only review published vocabulary')
assert.match(migration, /grant execute on function public\.review_vocabulary_item\(uuid, boolean\)\s+to authenticated/i,
  'Vocabulary review RPC must remain restricted to authenticated users')
assert.match(vocabularyHub, /\.eq\('language_code', languageCode\)/,
  'Vocabulary catalogue must remain scoped to the selected language')
assert.match(vocabularyHub, /review_vocabulary_item/,
  'Learner review actions must use the protected review RPC')
assert.match(vocabularyHub, /Practise again/,
  'Learners must be able to return known words to their learning list')
assert.match(vocabularyHub, /review_count/,
  'Vocabulary review counts must remain visible')

console.log('Phase 4 English vocabulary access: 9 checks passed.')
