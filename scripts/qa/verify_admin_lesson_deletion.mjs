import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const migration = await readFile(
  new URL('../../supabase/migrations/20261213110000_admin_safe_lesson_deletion.sql', import.meta.url),
  'utf8',
)
const dashboard = await readFile(
  new URL('../../apps/web/src/components/AdminDashboard.tsx', import.meta.url),
  'utf8',
)

assert.match(migration, /auth\.uid\(\) is null or not exists/i)
assert.match(migration, /ur\.role = 'admin'/i)
assert.match(migration, /public\.lesson_progress/i)
assert.match(migration, /public\.lesson_attempts/i)
assert.match(migration, /public\.curriculum_module_lessons/i)
assert.match(migration, /unpublish it instead/i)
assert.match(migration, /revoke all on function public\.admin_delete_learning_lesson\(uuid\) from public, anon/i)
assert.match(migration, /grant execute on function public\.admin_delete_learning_lesson\(uuid\) to authenticated/i)
assert.match(dashboard, /admin_delete_learning_lesson/)
assert.match(dashboard, /window\.confirm/)
assert.match(dashboard, /Learners have used this lesson\. Unpublish it instead/i)

console.log('PASS: admin lesson deletion requires admin role and blocks deletion when learner history or curriculum links exist')
