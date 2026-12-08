import fs from 'node:fs'
import path from 'node:path'

const PRODUCTION_PROJECT_REF = 'kerjjriefofofqtlkfcx'

export function loadTestEnv() {
  const envPath = path.resolve('.env.test.local')
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq <= 0) continue
      const key = trimmed.slice(0, eq).trim()
      const val = trimmed.slice(eq + 1).trim()
      if (!process.env[key]) process.env[key] = val
    }
  }
}

export function assertSafeTestTarget({ requireServiceRole = false } = {}) {
  loadTestEnv()

  const url = process.env.E2E_SUPABASE_URL ?? ''
  const publishableKey = process.env.E2E_SUPABASE_PUBLISHABLE_KEY ?? ''
  const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY ?? ''

  if (!url || !publishableKey) {
    throw new Error(
      'E2E environment not configured. Copy .env.test.example to .env.test.local and point it to a staging or local Supabase instance.',
    )
  }

  if (url.includes(PRODUCTION_PROJECT_REF)) {
    throw new Error(
      `BLOCKED: E2E_SUPABASE_URL points to the production project (${PRODUCTION_PROJECT_REF}). Refusing to run test mutations.`,
    )
  }

  if (process.env.E2E_ALLOW_TEST_MUTATIONS !== 'true') {
    throw new Error(
      'BLOCKED: Set E2E_ALLOW_TEST_MUTATIONS=true in .env.test.local to confirm this is an isolated test environment.',
    )
  }

  if (requireServiceRole && !serviceRoleKey) {
    throw new Error('E2E_SUPABASE_SERVICE_ROLE_KEY is required for fixture seeding and reset.')
  }

  return { url, publishableKey, serviceRoleKey }
}
