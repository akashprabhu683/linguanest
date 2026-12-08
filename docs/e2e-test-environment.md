# LinguaNest Isolated E2E Test Environment

This guide explains how to configure, seed, run, and reset an isolated E2E test environment for authenticated learner and admin verification **without** touching production user data.

## 1. Environment Decision: Staging Project vs. Local Supabase

- **Recommended (No Docker required):** A dedicated **Supabase staging project** configured in `.env.test.local` (gitignored).
- **Alternative (Requires Docker Desktop):** Local Supabase (`npx supabase start` at `http://127.0.0.1:54321`).

## 2. Configuration

1. Copy `.env.test.example` to `.env.test.local` at the repository root.
2. Fill in your staging (or local) Supabase URL, publishable key, service-role key, and test account passwords.
3. Keep `E2E_ALLOW_TEST_MUTATIONS=true` in `.env.test.local`.

> **Production Safety Guard:** `scripts/e2e/safety-guard.mjs` automatically blocks execution if `E2E_SUPABASE_URL` points to the production project (`kerjjriefofofqtlkfcx`) or if `E2E_ALLOW_TEST_MUTATIONS` is not `true`.

## 3. Seed, Run, and Reset

```powershell
# 1. Seed isolated test accounts (e2e-learner-1, e2e-learner-2, e2e-admin)
node scripts/e2e/seed-test-fixtures.mjs

# 2. Run authenticated E2E verification
node scripts/e2e/run-authenticated-e2e.mjs

# 3. Reset test account progress & e2e-* fixtures cleanly
node scripts/e2e/reset-test-fixtures.mjs
```
