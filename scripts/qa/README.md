# LinguaNest QA & Verification Scripts

This directory contains automated offline, read-only integration, and isolated E2E verification scripts.

## Safety Policy

- **Production mutations are strictly prohibited.** Never run seed, reset, or mutating E2E tests against the production Supabase project (`kerjjriefofofqtlkfcx`).
- `scripts/e2e/safety-guard.mjs` automatically blocks execution if `E2E_SUPABASE_URL` targets production or if `E2E_ALLOW_TEST_MUTATIONS !== 'true'`.
- Keep `.env.test.local` gitignored and never commit secrets or service-role keys.

## Script Classification

### 1. Offline Scripts (Safe in CI & Local — Zero Network Calls)

Run all offline scripts at once with:

```powershell
npm run qa:offline
```

| Script | Purpose |
| --- | --- |
| `scripts/qa/verify_foundation_audit.mjs` | Audits all 9 languages in `20261130070941_foundations_all_languages.sql`. |
| `scripts/qa/verify_foundations_acceptance.mjs` | Verifies Foundation modules, exercises, and listening mappings against `CurriculumHub.tsx`. |
| `scripts/qa/verify_matching_and_sentence_order.mjs` | Verifies legacy (`::`) matching, structured (`MatchingOptionGroup`) matching, and sentence-order evaluation. |
| `scripts/qa/verify_phase13_acceptance.mjs` | Verifies Phase 13 vocabulary review and admin vocabulary validation logic. |
| `scripts/qa/verify_phase14_acceptance.mjs` | Verifies Phase 14 matching & sentence-arrangement validation and UI logic. |
| `scripts/qa/verify_targeted_foundation_retest.mjs` | Regression test for the 7 corrected Foundation exercises and Spanish `"a"` listening playback. |
| `scripts/qa/verify_safety_and_auth_logic.mjs` | Verifies E2E safety-guard production blocking, env validation, and mocked auth/role authorization logic. |

### 2. Read-Only Integration Scripts (Anon Supabase SELECT / RPC Checks Only)

These scripts connect to Supabase using the public anon key solely to verify RLS/RPC protections and public language catalogue availability. They perform **no** writes:

- `scripts/qa/verify_phase15_acceptance.mjs`
- `scripts/qa/verify_phase18a_acceptance.mjs`
- `scripts/qa/verify_phase18_remaining_acceptance.mjs`

### 3. Mutating Integration Scripts (`scripts/e2e/` — Isolated Staging/Local DB Only)

These scripts require `.env.test.local` pointing to a dedicated **staging** or **local** Supabase instance:

1. Copy `.env.test.example` to `.env.test.local` and fill in your staging/local credentials with `E2E_ALLOW_TEST_MUTATIONS=true`.
2. Seed test accounts: `node scripts/e2e/seed-test-fixtures.mjs`
3. Run authenticated E2E tests: `node scripts/e2e/run-authenticated-e2e.mjs`
4. Reset test fixtures: `node scripts/e2e/reset-test-fixtures.mjs`
