import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const edgeFunction = await readFile(
  new URL('../../supabase/functions/admin-user-access/index.ts', import.meta.url),
  'utf8',
)
const adminUi = await readFile(
  new URL('../../apps/web/src/components/AdminWorkspaceOverview.tsx', import.meta.url),
  'utf8',
)

assert.match(edgeFunction, /ctx\.supabase\.auth\.getUser\(\)/)
assert.match(edgeFunction, /actorRole\?\.role !== "admin"/)
assert.match(edgeFunction, /targetRole\.role !== "learner"/)
assert.match(edgeFunction, /targetUserId === actor\.id/)
assert.match(edgeFunction, /ban_duration: body\.action === "suspend" \? "876000h" : "none"/)
assert.match(edgeFunction, /admin\.auth\.admin\.listUsers/)
assert.match(edgeFunction, /admin\.auth\.admin\.updateUserById/)
assert.match(edgeFunction, /createSupabaseContext\(request, \{ auth: "user" \}\)/)
assert.match(edgeFunction, /ctx\.supabaseAdmin/)
assert.match(edgeFunction, /ctx\.supabase\.auth\.getUser\(\)/)
assert.doesNotMatch(edgeFunction, /SUPABASE_SERVICE_ROLE_KEY|service_role/i)
assert.match(edgeFunction, /linguanest-beige\.vercel\.app/)
assert.doesNotMatch(edgeFunction, /deleteUser\(/)

assert.match(adminUi, /functions\.invoke\('admin-user-access'/)
assert.match(adminUi, /window\.confirm/)
assert.match(adminUi, /Protected admin/)
assert.match(adminUi, /is_suspended === null/)
assert.match(adminUi, /Existing access tokens may remain usable until they expire/)
assert.doesNotMatch(adminUi, /SERVICE_ROLE|SECRET_KEYS|service_role/i)

console.log('PASS: admin account controls verify server-side roles, protect admin/self accounts, and never expose server credentials')
