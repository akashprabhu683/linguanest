# LinguaNest QA Verification Scripts

This directory contains automated acceptance and regression verification scripts from previous development phases. None of these scripts modify production database records or contain private/admin credentials.

## Prerequisites

- **Node.js** (v22+)
- **Workspace dependencies** installed (`npm install` at the repository root)
- Run all commands from the **repository root** (`linguanest/`).

## Scripts

| Script | Purpose | Network / Supabase |
| --- | --- | --- |
| `verify_foundation_audit.mjs` | Audits all 9 languages in the Foundation curriculum SQL migration (`20261130070941_foundations_all_languages.sql`). | Offline (local files only) |
| `verify_foundations_acceptance.mjs` | Verifies Foundation curriculum modules, exercises, and listening playback mappings against `CurriculumHub.tsx`. | Offline (local files only) |
| `verify_matching_and_sentence_order.mjs` | Verifies legacy (`::`) matching, structured (`MatchingOptionGroup`) matching, and sentence-order exercise parsing and evaluation. | Offline (local simulation) |
| `verify_phase13_acceptance.mjs` | Verifies Phase 13 vocabulary review and admin vocabulary management logic. | Offline (local simulation) |
| `verify_phase14_acceptance.mjs` | Verifies Phase 14 expanded quiz system (matching & sentence-arrangement validation and UI logic). | Offline (local simulation) |
| `verify_phase15_acceptance.mjs` | Verifies Phase 15 progress analytics engine and read-only anon RLS/RPC security checks. | Read-only anon Supabase client |
| `verify_phase18a_acceptance.mjs` | Verifies Phase 18A French beginner content expansion and read-only anon Supabase security checks. | Read-only anon Supabase client |
| `verify_phase18_remaining_acceptance.mjs` | Verifies Phase 18 beginner expansion across `es`, `ja`, `ko`, `ta`, `hi`, `zh`, `ar`, RTL `dir="auto"` attributes, and read-only anon Supabase checks. | Read-only anon Supabase client |
| `verify_targeted_foundation_retest.mjs` | Regression test for the 7 corrected Foundation exercises and Spanish `"a"` listening playback. | Offline (local files only) |

## Running the Scripts

Run an individual script from the repository root:

```powershell
node scripts/qa/verify_matching_and_sentence_order.mjs
```

Run all QA scripts in PowerShell:

```powershell
Get-ChildItem scripts/qa/*.mjs | ForEach-Object {
  Write-Host "Running $($_.Name)..." -ForegroundColor Cyan
  node $_.FullName
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
```
