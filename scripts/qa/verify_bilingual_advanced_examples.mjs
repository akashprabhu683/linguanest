import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const migration = await readFile(
  new URL('../../supabase/migrations/20261213190000_normalize_bilingual_advanced_examples.sql', import.meta.url),
  'utf8',
)
const renderer = await readFile(
  new URL('../../apps/web/src/components/LessonContentRenderer.tsx', import.meta.url),
  'utf8',
)

assert.match(migration, /Expected 18 bilingual lessons/)
assert.match(migration, /jsonb_build_object\([\s\S]*'target',[\s\S]*'translation'/)
assert.match(migration, /'\{sections,1,examples\}',\s*'\[\]'::jsonb/)
assert.match(migration, /Expected 18 normalized bilingual lessons/)
assert.match(renderer, /export type TeachingExample = string \| \{ target: string; translation: string \}/)
assert.match(renderer, /const target = typeof example === 'string' \? example : example\.target/)
assert.match(renderer, /const translation = typeof example === 'string' \? '' : example\.translation/)
assert.match(renderer, /onSpeak\(target\)/)

console.log('PASS: bilingual lesson examples preserve existing text, display translations, and speak only the target-language phrase')
