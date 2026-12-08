import { createClient } from '@supabase/supabase-js'
import { assertSafeTestTarget } from './safety-guard.mjs'

const { url, serviceRoleKey } = assertSafeTestTarget({ requireServiceRole: true })
const admin = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })

async function ensureUser(email, password, displayName) {
  const { data: listData, error: listError } = await admin.auth.admin.listUsers({ perPage: 200 })
  if (listError) throw listError
  const existing = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
  if (existing) return existing

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  })
  if (error) throw error
  return data.user
}

const learner1 = await ensureUser(
  process.env.E2E_LEARNER_EMAIL || 'e2e-learner-1@linguanest.test',
  process.env.E2E_LEARNER_PASSWORD || 'ChangeMe-E2E-Learner-1!',
  'E2E Learner One',
)
const learner2 = await ensureUser(
  process.env.E2E_LEARNER2_EMAIL || 'e2e-learner-2@linguanest.test',
  process.env.E2E_LEARNER2_PASSWORD || 'ChangeMe-E2E-Learner-2!',
  'E2E Learner Two',
)
const adminUser = await ensureUser(
  process.env.E2E_ADMIN_EMAIL || 'e2e-admin@linguanest.test',
  process.env.E2E_ADMIN_PASSWORD || 'ChangeMe-E2E-Admin-1!',
  'E2E Admin',
)

// Grant admin role to e2e-admin only
const { error: roleError } = await admin
  .from('user_roles')
  .upsert({ user_id: adminUser.id, role: 'admin' }, { onConflict: 'user_id,role' })
if (roleError) throw roleError

console.log('Seeded isolated E2E test accounts:', {
  learner1: learner1.id,
  learner2: learner2.id,
  admin: adminUser.id,
})
