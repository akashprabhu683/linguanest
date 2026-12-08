import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { assertSafeTestTarget } from './safety-guard.mjs'

const { url, publishableKey } = assertSafeTestTarget()

const learnerEmail = process.env.E2E_LEARNER_EMAIL || 'e2e-learner-1@linguanest.test'
const learnerPassword = process.env.E2E_LEARNER_PASSWORD || ''
const learner2Email = process.env.E2E_LEARNER2_EMAIL || 'e2e-learner-2@linguanest.test'
const learner2Password = process.env.E2E_LEARNER2_PASSWORD || ''
const adminEmail = process.env.E2E_ADMIN_EMAIL || 'e2e-admin@linguanest.test'
const adminPassword = process.env.E2E_ADMIN_PASSWORD || ''

if (!learnerPassword || !learner2Password || !adminPassword) {
  throw new Error('Set E2E_LEARNER_PASSWORD, E2E_LEARNER2_PASSWORD, and E2E_ADMIN_PASSWORD in .env.test.local')
}

const learner1 = createClient(url, publishableKey, { auth: { persistSession: false } })
const learner2 = createClient(url, publishableKey, { auth: { persistSession: false } })
const adminClient = createClient(url, publishableKey, { auth: { persistSession: false } })

// 1. Learner & Admin Authentication
const { error: l1Err } = await learner1.auth.signInWithPassword({ email: learnerEmail, password: learnerPassword })
assert.ok(!l1Err, `Learner 1 sign-in failed: ${l1Err?.message}`)

const { error: l2Err } = await learner2.auth.signInWithPassword({ email: learner2Email, password: learner2Password })
assert.ok(!l2Err, `Learner 2 sign-in failed: ${l2Err?.message}`)

const { error: admErr } = await adminClient.auth.signInWithPassword({ email: adminEmail, password: adminPassword })
assert.ok(!admErr, `Admin sign-in failed: ${admErr?.message}`)
console.log('[PASS] 1. Authenticated Learner 1, Learner 2, and Admin')

// 2. Role Protection (Learner blocked from admin RPC, Admin allowed)
const { error: learnerAdminErr } = await learner1.rpc('admin_list_learning_content')
assert.ok(learnerAdminErr, 'Learner must be blocked from admin_list_learning_content')
const { data: adminLessons, error: adminListErr } = await adminClient.rpc('admin_list_learning_content')
assert.ok(!adminListErr && Array.isArray(adminLessons), 'Admin can list learning content')
console.log('[PASS] 2. Admin role protection verified')

// 3. Language selection, Lesson opening, Exercise retry & XP/Analytics
const { error: switchErr } = await learner1.rpc('switch_learning_language', { p_language_code: 'fr' })
assert.ok(!switchErr, `Language switch failed: ${switchErr?.message}`)

const { data: frLessons } = await learner1
  .from('lessons')
  .select('id, slug')
  .eq('language_code', 'fr')
  .eq('is_published', true)
  .limit(1)
assert.ok(frLessons?.length, 'Published French lesson available')

const { error: startErr } = await learner1.rpc('start_lesson', { p_lesson_id: frLessons[0].id })
assert.ok(!startErr, `start_lesson failed: ${startErr?.message}`)

const { data: analytics } = await learner1.rpc('get_learning_analytics', { p_language_code: 'fr', p_timezone: 'UTC' })
assert.ok(analytics, 'Analytics returned for Learner 1')
console.log('[PASS] 3. Language switch, lesson start, and analytics verified')

// 4. Cross-account data isolation
const { data: l2Progress } = await learner2.from('lesson_progress').select('id').eq('lesson_id', frLessons[0].id)
assert.equal(l2Progress?.length ?? 0, 0, 'Learner 2 must not see Learner 1 progress')
console.log('[PASS] 4. Cross-account isolation verified')

console.log('\nALL ISOLATED E2E AUTHENTICATED CHECKS PASSED!')
