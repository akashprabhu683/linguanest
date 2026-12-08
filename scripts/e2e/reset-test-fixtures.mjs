import { createClient } from '@supabase/supabase-js'
import { assertSafeTestTarget } from './safety-guard.mjs'

const { url, serviceRoleKey } = assertSafeTestTarget({ requireServiceRole: true })
const admin = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })

const testEmails = [
  process.env.E2E_LEARNER_EMAIL || 'e2e-learner-1@linguanest.test',
  process.env.E2E_LEARNER2_EMAIL || 'e2e-learner-2@linguanest.test',
  process.env.E2E_ADMIN_EMAIL || 'e2e-admin@linguanest.test',
].map((e) => e.toLowerCase())

const { data: listData, error: listError } = await admin.auth.admin.listUsers({ perPage: 200 })
if (listError) throw listError

const testUserIds = listData.users
  .filter((u) => u.email && testEmails.includes(u.email.toLowerCase()))
  .map((u) => u.id)

if (testUserIds.length > 0) {
  for (const table of ['lesson_attempts', 'lesson_progress', 'xp_ledger', 'vocabulary_progress', 'user_languages']) {
    const { error } = await admin.from(table).delete().in('user_id', testUserIds)
    if (error) throw new Error(`Failed resetting ${table}: ${error.message}`)
  }
}

// Clean up any e2e-* fixture lessons
const { error: lessonError } = await admin.from('lessons').delete().like('slug', 'e2e-%')
if (lessonError) throw lessonError

console.log(`Reset isolated E2E state for ${testUserIds.length} test account(s).`)
