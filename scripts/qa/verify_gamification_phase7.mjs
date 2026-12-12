import assert from 'node:assert/strict'
import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file) => readFile(path.join(root, file), 'utf8')

const migration = await read('supabase/migrations/20261212180000_complete_gamification_requirements.sql')
const hub = await read('apps/web/src/components/GamificationHub.tsx')
const vocabulary = await read('apps/web/src/components/VocabularyHub.tsx')

assert.match(migration, /create or replace function public\.get_gamification_leaderboard/i)
assert.match(migration, /revoke all on function public\.get_gamification_leaderboard\(text, integer\) from public, anon/i)
assert.match(migration, /grant execute on function public\.get_gamification_leaderboard\(text, integer\) to authenticated/i)
assert.match(migration, /case when visible\.user_id = v_user_id then 'You'/i)
assert.match(migration, /else 'Learner '/i)
assert.match(migration, /event_date >= v_week_start/i)
assert.match(migration, /count\(distinct la\.exercise_id\)/i)
assert.match(migration, /'Answer five different exercises correctly today'/i)
assert.match(migration, /private\.award_learning_xp\([\s\S]*?'vocabulary'[\s\S]*?p_vocabulary_item_id[\s\S]*?2/i)
assert.match(hub, /get_gamification_leaderboard/)
assert.match(hub, /Weekly leaderboard/)
assert.match(hub, /anonymous labels/i)
assert.match(vocabulary, /linguanest:activity-updated/)

console.log('PASS: gamification leaderboard privacy, weekly scope, vocabulary XP idempotency, and distinct-exercise challenge')
