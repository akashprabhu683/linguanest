# LinguaNest architecture

## Runtime
- React + TypeScript + Vite serves the responsive browser application.
- Express provides application-specific API endpoints and server-side validation.
- Supabase Auth handles identity and sessions.
- PostgreSQL stores learning content, enrolments, attempts, and progress.
- Row Level Security protects user-owned records. Admin authorization is based on trusted role records managed server-side.

## Application areas
1. Public: landing page, registration, sign-in.
2. Student: onboarding, language selection, dashboard, lessons, vocabulary, quizzes, progress, achievements.
3. Admin: user/course/lesson/vocabulary/quiz management and learning statistics.

## Language model
English is the default interface language. Each learner may have one active additional learning language from French, German, Spanish, Japanese, Korean, Tamil, Hindi, Chinese, or Arabic. Historical enrolments and progress must be retained when the active language changes.

## Initial visual system
- Deep teal: #143F43
- Mint: #D5F0E6
- Warm cream: #FAF8F2
- Coral: #E87961
- Slate: #52616B

## Security boundaries
- Browser receives only the Supabase project URL and publishable key.
- Secret/service-role credentials must never be included in Vite environment variables.
- Every public table requires RLS and explicit grants appropriate to the intended Data API access.
- Never authorize using user-editable auth user metadata.
- Express endpoints must validate input and verify user identity before user-specific operations.
