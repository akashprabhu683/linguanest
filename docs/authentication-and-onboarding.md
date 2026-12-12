# Phase 1 — Authentication and language selection

## Implemented flow

- Learners register and sign in with email and password using Supabase Auth.
- Password recovery sends a Supabase Auth reset link; the reset flow allows the learner to set a new password.
- Learner profile and default learner role are created by the trusted database Auth-user trigger.
- Administrator accounts are privately provisioned. Public administrator registration is disabled.
- English is automatically available as the default course and does not require an additional-language enrolment row.
- During the first authenticated learner session, a learner without an active additional-language enrolment must select one of the nine available languages before entering the learning workspace.
- English is excluded from the additional-language picker.
- Learners can change their additional language later. Previous enrolments are deactivated, not deleted, and learning history remains available.
- Authentication state is restored from the Supabase session.

## Available additional languages

French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, and Modern Standard Arabic.

## Database and security

- Browser Supabase client uses only VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
- No service-role or secret key is used in browser code.
- RLS controls profile and enrolment records.
- Language switching uses the authenticated switch_learning_language(text) RPC and database-level one-active-language enforcement.
- The UI never assigns an administrator role.
- The Express API validates bearer tokens with Supabase Auth; browser-supplied identity data is not trusted.
- English is rejected by the additional-language switch RPC because it is the automatic default course.

## Local configuration

Copy apps/web/.env.example to apps/web/.env.local and configure the Supabase project URL and publishable key. The API uses SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Never put a secret/service-role key in a VITE_* variable.

Configure the Supabase Auth Site URL and allowed redirect URLs for every intended local and hosted origin. Email confirmation behavior depends on the Auth settings of the target project.

## Verification record

- [x] Registration and registration email manually tested.
- [x] Sign-in manually tested.
- [x] Forgot-password email/reset link manually tested.
- [x] Password reset manually tested.
- [x] Additional-language selection manually tested.
- [x] Language change manually tested; previous learning progress was retained.
- [x] Dashboard refresh after onboarding and language selection verified.
- [ ] Complete a real registration/email-confirmation/login/password-reset flow against a dedicated non-production test account before any public launch.
- [ ] Verify production Site URL, redirect allowlist, email templates/delivery, and leaked-password protection in the intended hosted Supabase project.
