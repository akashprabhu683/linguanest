import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync('apps/web/src/App.tsx', 'utf8')
const identityMigration = readFileSync('supabase/migrations/20261128133000_identity_and_language_enrolment.sql', 'utf8')
const languageSwitchMigration = readFileSync('supabase/migrations/20261211180000_serialize_language_switches.sql', 'utf8')
const onboardingDocs = readFileSync('docs/authentication-and-onboarding.md', 'utf8')

console.log('=================================================================')
console.log('   OFFLINE QA: PHASE 1 AUTHENTICATION & LANGUAGE ONBOARDING')
console.log('=================================================================\n')

// Authentication entry points and recovery.
assert.match(app, /supabase\.auth\.signUp\(/, 'Learner registration must use Supabase Auth')
assert.match(app, /supabase\.auth\.signInWithPassword\(/, 'Sign-in must use Supabase Auth')
assert.match(app, /supabase\.auth\.resetPasswordForEmail\(/, 'Forgot password must send a Supabase reset email')
assert.match(app, /supabase\.auth\.updateUser\(\{ password: newPassword \}\)/, 'Password recovery must update the authenticated password')
assert.match(app, /supabase\.auth\.onAuthStateChange\(/, 'Auth state changes must be observed')
assert.match(app, /supabase\.auth\.signOut\(/, 'Sign-out must use Supabase Auth')
console.log('  [PASS] Supabase registration, sign-in, recovery, session and sign-out flows are present')

// Trusted account initialization.
assert.match(identityMigration, /after insert on auth\.users/i, 'Auth user trigger must initialize new accounts')
assert.match(identityMigration, /insert into public\.profiles/i, 'New accounts must receive a profile')
assert.match(identityMigration, /insert into public\.user_roles\s*\(user_id, role\)\s*values\s*\(new\.id, 'learner'\)/i, 'New public registrations must receive the learner role')
assert.match(identityMigration, /create unique index user_languages_one_active_per_user/i, 'Database must constrain active language enrolment')
console.log('  [PASS] Database initializes learner profiles and roles and constrains enrolment')

// English default and the nine selectable additional languages.
assert.match(app, /useState\('en'\)/, 'English must be the initial learning course')
assert.match(app, /\.neq\('code', 'en'\)/, 'English must be excluded from the additional-language picker')
assert.match(app, /English is automatically included as your default learning language/i, 'Onboarding must explain the automatic English course')
assert.match(app, /Available additional languages/, 'Onboarding must present the additional-language options')
assert.match(app, /!activeLanguage\s*\?\s*\(/, 'Learners without an additional language must complete onboarding before entering the workspace')
assert.match(app, /switch_learning_language/, 'Language selection must use the database RPC')
console.log('  [PASS] English default and mandatory second-language onboarding are present')

// The RPC must be authenticated, invoker-safe, serialized and limited to one non-English course.
assert.match(languageSwitchMigration, /security invoker/i, 'Language switch must execute with caller permissions')
assert.match(languageSwitchMigration, /auth\.uid\(\)/, 'Language switch must identify the authenticated learner')
assert.match(languageSwitchMigration, /pg_advisory_xact_lock/, 'Concurrent language switches must be serialized per learner')
assert.match(languageSwitchMigration, /language_code\s*<>\s*'en'/, 'Language switch must preserve English as the default course')
assert.match(languageSwitchMigration, /deactivated_at\s*=\s*now\(\)/, 'Previous enrolments must be retained as inactive history')
assert.match(languageSwitchMigration, /grant execute on function public\.switch_learning_language\(text\) to authenticated/i, 'Only authenticated users may execute the switch RPC')
console.log('  [PASS] Language switching is serialized, authenticated and history-preserving')

// Documentation must distinguish implemented source from manual acceptance checks.
assert.match(onboardingDocs, /Phase 1 — Authentication and language selection/)
assert.match(onboardingDocs, /Complete a real registration\/email-confirmation\/login\/password-reset flow/)
console.log('  [PASS] Phase 1 documentation contains real-account acceptance checks')

console.log('\nALL PHASE 1 OFFLINE QA CHECKS PASSED!')
