# Authentication and language onboarding — Phase 6

## Implemented

- Email/password registration using Supabase Auth.
- Email/password sign-in.
- Browser session restoration with `getSession()`.
- Auth state updates with `onAuthStateChange()`; subscription is cleaned up on unmount.
- Sign-out.
- Registration sends `display_name` as non-authoritative user metadata. The database trigger uses it only to initialize the profile display name.
- Authenticated language catalogue loading from `public.languages`.
- Current active language enrolment loading from `public.user_languages`.
- Language selection and switching through the transactional `switch_learning_language` RPC.
- UI states for missing environment configuration, loading, errors, email confirmation, and active language.
- English remains the interface default. Exactly one additional language can be active.

## Security boundaries

- Browser Supabase client uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- No service-role or secret key is used in browser code.
- Database RLS and explicit grants remain the authorization boundary for profile and enrolment records.
- The language-switch RPC is SECURITY INVOKER and only executable by authenticated users.
- The UI never assigns an admin role. The trusted role table is not writable by browser users.
- The Express API continues to validate bearer tokens with `supabase.auth.getUser(token)`; browser-supplied identity data is not trusted.

## Local configuration

Copy `apps/web/.env.example` to `apps/web/.env.local` and configure:

```dotenv
VITE_SUPABASE_URL=https://kerjjriefofofqtlkfcx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_project_key
VITE_API_BASE_URL=/api
```

Use the actual publishable key from the Supabase project dashboard. Do not put secret/service-role keys in any `VITE_*` variable.

Supabase Auth email confirmation is controlled by the project's Auth settings. If confirmation is enabled, a newly registered user must follow the email link before signing in. Configure the site's Site URL and allowed redirect URLs in Supabase Auth for local and deployed origins.

## Verification status

Source implementation is committed. It has not yet been installed, typechecked, browser-tested, or exercised with a real account in a local runtime. These remain explicit acceptance checks; no end-to-end success is claimed yet.

## Acceptance checklist

- [ ] Install dependencies and generate the npm lockfile.
- [ ] Run root typecheck and production build.
- [ ] Configure local Supabase environment variables.
- [ ] Register a test learner and confirm the email flow.
- [ ] Verify profile and learner role are automatically created.
- [ ] Sign in and load the language catalogue.
- [ ] Select one language and verify the active enrolment row.
- [ ] Switch languages and verify the previous row becomes inactive.
- [ ] Verify a second active enrolment cannot be created.
- [ ] Sign out and confirm protected learning data is no longer shown.
