# LinguaNest architecture

## Runtime

- React 19, TypeScript, and Vite serve the browser application.
- Express 5 provides application-specific API endpoints and server-side validation.
- Supabase Auth handles identity and sessions.
- Supabase PostgreSQL stores learning content, enrolments, attempts, progress, rewards, and administrative records.
- Row Level Security protects learner-owned data. Administrator authorization uses trusted role records and server/database checks.
- GitHub Actions validates TypeScript, runs offline QA, builds both workspaces, and runs the configured Playwright browser suite.

## System architecture diagram

```mermaid
flowchart TB
    subgraph CLIENT["Client layer — Vercel"]
        BROWSER["Learner / Administrator"]
        SPA["React 19 + TypeScript + Vite SPA"]
        BROWSER --> SPA
    end

    subgraph IDENTITY["Identity — Supabase Auth"]
        AUTH["Registration, sign-in, sessions, access tokens"]
    end

    subgraph API["Application API — Render"]
        EXPRESS["Express 5 API"]
        VALIDATE["JWT verification + Zod validation"]
        EXPRESS --> VALIDATE
    end

    subgraph DATA["Data layer — Supabase PostgreSQL"]
        PUBLIC["public schema — learning content, enrolments, progress, quizzes, vocabulary, rewards"]
        PRIVATE["private schema — protected exercise answers and administrative support data"]
        RLS["Row Level Security + grants"]
        RPC["Authenticated RPCs — submissions, progress, analytics, gamification, admin operations"]
        PUBLIC --- RLS
        PRIVATE --- RPC
        RLS --- RPC
    end

    SPA -->|"Auth requests"| AUTH
    AUTH -->|"User session / JWT"| SPA
    SPA -->|"Published reads + user-scoped RPCs"| RLS
    SPA -->|"Bearer JWT — dashboard overview"| EXPRESS
    VALIDATE -->|"Verified user JWT forwarded; no service-role key"| RPC
    RPC --> PUBLIC
    RPC --> PRIVATE
    RPC -->|"Scoped result"| SPA
```

**Request boundaries:** The browser authenticates with Supabase Auth. Most learner content and user-scoped database operations use Supabase under RLS and authenticated RPCs. The dashboard overview additionally passes through the Express API, which verifies the bearer token and forwards the same user JWT to the SECURITY INVOKER database function. Protected answer records remain in the private schema and are evaluated by the submission RPC rather than fetched directly by the browser.

## Application areas

1. Public: landing page, registration, sign-in, password recovery.
2. Learner: onboarding, language selection, dashboard, lessons, vocabulary, exercises, progress, challenges, achievements, leaderboard, feedback.
3. Administrator: overview, user directory, learner progress, course statistics, lesson/exercise/vocabulary management, curriculum quality, issue responses.

## Language model

English is the default course and remains available to every learner. Each learner may select one active additional learning language from French, German, Spanish, Japanese, Korean, Tamil, Hindi, Simplified Chinese, or Modern Standard Arabic. Previous enrolments and progress are retained when the active additional language changes.

English is served through the English Learning Hub; the nine additional-language courses use the structured curriculum experience. Progress, analytics, vocabulary review, XP, goals, and leaderboard context are language-scoped.

## Main data flow

1. Supabase Auth establishes the authenticated user.
2. The application reads the user's profile, trusted role, and active additional-language enrolment.
3. Published lesson and vocabulary content is read from public tables under RLS.
4. Protected exercise answers remain in the private schema. Authenticated RPCs validate submissions and persist attempts/progress.
5. Analytics and dashboard RPCs return aggregates for the authenticated learner and selected language.
6. Protected reward functions write XP and challenge rewards only after validating the underlying learning action.
7. Admin RPCs verify trusted administrator roles before privileged management operations.

## Express API integration

The Express API is the application-specific Node backend. The learner dashboard overview is routed through `GET /api/dashboard/overview?language_code=<code>`.

1. The browser obtains the current Supabase session access token and sends it as a Bearer token to Express.
2. Express verifies the token with Supabase Auth before entering the route.
3. Zod validates the requested language code against the supported course codes.
4. Express creates a Supabase client carrying the same user's access token and calls `get_dashboard_overview`.
5. The database evaluates the SECURITY INVOKER RPC and existing RLS/language-access rules as the signed-in user; the API does not use a service-role key.
6. Express returns the dashboard data or a structured error response.

Local Vite development proxies `/api` to the Express server on port 5000. Production integration requires a separately hosted API URL configured through `VITE_API_BASE_URL`; a merged API route alone does not make the hosted dashboard use it.

## Visual system

The current interface uses Electric Violet #834DFB, hover violet #6D28D9, Blue Chalk #F5F3FF, Midnight Indigo #1E1B4B, and Turbo Yellow #F0E100 with dark-indigo text for contrast. The design uses compact, sharp-edged components, thin borders, and offset shadows rather than pill-shaped cards.

Typography: Fraunces for display, Plus Jakarta Sans for interface text, and JetBrains Mono for technical labels.

## Security boundaries

- Browser receives only the Supabase project URL and publishable key.
- Secret/service-role credentials must never be included in Vite environment variables.
- Public-schema tables require explicit least-privilege grants and RLS policies.
- Never authorize using user-editable auth user metadata.
- Express endpoints validate input and verify identity with Supabase Auth before user-specific operations.
- User-specific API database calls forward the verified user's JWT, preserving RLS and SECURITY INVOKER behavior.
- Protected answer keys live in the non-exposed private schema.
- Privileged RPCs explicitly check authentication, language access, and/or administrator role as appropriate.

## Deployment boundary

The frontend Vercel deployment and the Express API hosting are separate. Verify the actual hosting project, production deployment, environment variables, authentication redirect URLs, API health endpoint, and authenticated dashboard request before recording the API integration as live. A Git merge or successful CI run does not deploy either service.
