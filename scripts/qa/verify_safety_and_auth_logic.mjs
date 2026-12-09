import assert from 'node:assert/strict'
import { assertSafeTestTarget } from '../e2e/safety-guard.mjs'

console.log('=================================================================')
console.log('   OFFLINE QA: E2E SAFETY GUARD & AUTH/ROLE AUTHORIZATION LOGIC')
console.log('=================================================================\n')

const savedEnv = { ...process.env }

function restoreEnv() {
  for (const key of [
    'E2E_SUPABASE_URL',
    'E2E_SUPABASE_PUBLISHABLE_KEY',
    'E2E_SUPABASE_SERVICE_ROLE_KEY',
    'E2E_ALLOW_TEST_MUTATIONS',
  ]) {
    if (savedEnv[key] === undefined) delete process.env[key]
    else process.env[key] = savedEnv[key]
  }
}

try {
  // 1. Missing test environment configuration
  delete process.env.E2E_SUPABASE_URL
  delete process.env.E2E_SUPABASE_PUBLISHABLE_KEY
  delete process.env.E2E_ALLOW_TEST_MUTATIONS
  assert.throws(
    () => assertSafeTestTarget(),
    /E2E environment not configured/,
    'Must reject missing E2E_SUPABASE_URL / E2E_SUPABASE_PUBLISHABLE_KEY',
  )
  console.log('  [PASS] 1. Rejects missing test environment configuration')

  // 2. Production Supabase URL rejection
  process.env.E2E_SUPABASE_URL = 'https://kerjjriefofofqtlkfcx.supabase.co'
  process.env.E2E_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test'
  process.env.E2E_ALLOW_TEST_MUTATIONS = 'true'
  assert.throws(
    () => assertSafeTestTarget(),
    /BLOCKED: E2E_SUPABASE_URL points to the production project/,
    'Must block production project ref kerjjriefofofqtlkfcx',
  )
  console.log('  [PASS] 2. Blocks production Supabase project URL')

  // 3. Test mutation opt-in enforcement
  process.env.E2E_SUPABASE_URL = 'https://staging-example.supabase.co'
  process.env.E2E_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_staging'
  process.env.E2E_ALLOW_TEST_MUTATIONS = 'false'
  assert.throws(
    () => assertSafeTestTarget(),
    /BLOCKED: Set E2E_ALLOW_TEST_MUTATIONS=true/,
    'Must require explicit E2E_ALLOW_TEST_MUTATIONS=true',
  )
  console.log('  [PASS] 3. Enforces E2E_ALLOW_TEST_MUTATIONS=true opt-in')

  // 4. Service-role key enforcement when required
  process.env.E2E_ALLOW_TEST_MUTATIONS = 'true'
  delete process.env.E2E_SUPABASE_SERVICE_ROLE_KEY
  assert.throws(
    () => assertSafeTestTarget({ requireServiceRole: true }),
    /E2E_SUPABASE_SERVICE_ROLE_KEY is required/,
    'Must require service-role key for fixture seed/reset',
  )
  console.log('  [PASS] 4. Enforces service-role key when requireServiceRole=true')
} finally {
  restoreEnv()
}

// 5. Mocked authentication & role authorization logic (offline)
function authorizeAdminAction(session, userRoles) {
  if (!session?.user?.id) {
    return { allowed: false, code: '42501', reason: 'Authentication required' }
  }
  const hasAdmin = userRoles.some((r) => r.user_id === session.user.id && r.role === 'admin')
  if (!hasAdmin) {
    return { allowed: false, code: '42501', reason: 'Administrator access required' }
  }
  return { allowed: true }
}

const roles = [{ user_id: 'admin-1', role: 'admin' }]
assert.equal(authorizeAdminAction(null, roles).allowed, false)
assert.equal(authorizeAdminAction({ user: { id: 'learner-1' } }, roles).allowed, false)
assert.equal(authorizeAdminAction({ user: { id: 'admin-1' } }, roles).allowed, true)
console.log('  [PASS] 5. Mocked authentication & admin role authorization verified')

console.log('\nALL OFFLINE SAFETY & AUTH LOGIC CHECKS PASSED!')
