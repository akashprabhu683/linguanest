# Phase 1 — Authentication and language selection

## Provider requirements covered

- Learners can register and sign in with email and password using Supabase Auth.
- Password recovery uses Supabase Auth email reset links.
- Learner profile and learner role are created by the trusted database trigger when an Auth account is created.
- Administrator accounts remain privately provisioned; public administrator registration is disabled.
- English is automatically available as the default course for every learner. It is represented by the default course code `en` and does not require a separate enrolment row.
- During the first authenticated learner session, a learner without an active additional-language enrolment must choose one of the nine available additional languages before entering the learning workspace.
- The additional-language catalogue is loaded from active rows in `public.languages`, excluding English.
- Learners can change their selected additional language later.
- Language changes use the transactional `public.switch_learning_language(text)` RPC. Previous enrolments are deactivated, not deleted, so their learning history remains available.
- A partial unique index permits at most one active non-English enrolment per learner. The language-switch RPC also takes a per-user transaction advisory lock to serialize concurrent requests.

## Available additional languages

French, German, Spanish, Japanese, Korean, Tamil, Hindi, Chinese, and Arabic.

## Security boundaries

- Browser Supabase client uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- No service-role or secret key is used in browser code.
- Database RLS controls profile and enrolment records.
- The language-switch RPC is `SECURITY INVOKER` and executable only by authenticated users.
- The UI never assigns an admin role. The trusted role table is not writable by browser users.
- The Express API validates bearer tokens with `supabase.auth.getUser(token)`; browser-supplied identity data is not trusted.
- English is rejected by the additional-language switch RPC because it is the automatic default course.

## Local configuration

Copy `apps/web/.env.example` to `apps/web/.env.local` and configure:

```dotenv
VITE_SUPABASE_URL=https://kerjjriefofofqtlkfcx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_project_key
VITE_API_BASE_URL=/api
```

Use the actual publishable key from the Supabase project dashboard. Do not put secret/service-role keys in any `VITE_*` variable.

Supabase Auth email confirmation is controlled by the project's Auth settings. If confirmation is enabled, a newly registered user must follow the email link before signing in. Configure the site's Site URL and allowed redirect URLs in Supabase Auth for local and deployed origins.

## Verification

- [x] Source implements registration, login, password recovery, sign-out, session restoration, and role verification.
- [x] Database creates a learner profile and learner role on Auth account creation.
- [x] English is the default course and excluded from the additional-language picker.
- [x] Learners without an additional-language enrolment are gated by onboarding until they choose one.
- [x] The language-switch RPC preserves prior enrolment history and serializes concurrent switches.
- [x] The database has a partial unique index enforcing at most one active non-English enrolment per learner.
- [ ] Run root typecheck and production build on the Phase 1 pull request.
- [ ] Complete a real registration/email-confirmation/login/password-reset flow with a test account.
- [ ] Verify choosing and changing an additional language in a browser.
- [ ] Verify the previous enrolment becomes inactive and learning history remains intact.

No live account records or production enrolments were changed while implementing this phase.
