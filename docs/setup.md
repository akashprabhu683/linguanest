# Local setup

## Prerequisites

- Node.js 22 LTS or a newer supported LTS release
- npm
- Git
- Access to a configured Supabase project for authenticated learning features

## Install dependencies

Run from the repository root:

    npm ci

## Configure environment variables

Create the web environment file:

    cp apps/web/.env.example apps/web/.env.local

Create the API environment file:

    cp apps/api/.env.example apps/api/.env

On Windows PowerShell:

    Copy-Item apps/web/.env.example apps/web/.env.local
    Copy-Item apps/api/.env.example apps/api/.env

### Web application

| Variable | Purpose |
| --- | --- |
| VITE_SUPABASE_URL | Supabase project URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | Supabase publishable key |
| VITE_API_BASE_URL | API base path; defaults to /api |

### API

| Variable | Purpose |
| --- | --- |
| PORT | API port; defaults to 5000 |
| NODE_ENV | Runtime environment |
| WEB_ORIGIN | Allowed web-app origin; local default is http://localhost:5173 |
| SUPABASE_URL | Supabase project URL |
| SUPABASE_PUBLISHABLE_KEY | Supabase publishable key used by the API |

Never put a Supabase secret/service-role key in a VITE_* variable or browser-accessible environment file. Do not commit either environment file.

## Start the applications

From the repository root:

    npm run dev

- Web application: http://localhost:5173
- API health endpoint: http://localhost:5000/api/health

The root development command starts both workspaces. The Vite development server proxies `/api` requests to the Express server.

## Express dashboard endpoint

The authenticated dashboard overview is available at:

    GET /api/dashboard/overview?language_code=en

Replace `en` with one supported code: `fr`, `de`, `es`, `ja`, `ko`, `ta`, `hi`, `zh`, or `ar`.

Send the current Supabase access token in the request header:

    Authorization: Bearer <access-token>

The API verifies the token, validates the language code, and calls the existing `get_dashboard_overview` RPC with the same user JWT. It does not use a service-role key; the RPC and RLS enforce the user's access.

## Validate changes

Run from the repository root:

    npm run typecheck
    npm run qa:offline
    npm run build
    npm run test:e2e
    npm run test --workspace @linguanest/api

The API unit test command uses Node's built-in test runner through the existing `tsx` development dependency; it does not add a test framework dependency.

Playwright browser tests run against a local Vite server. The authenticated learner journey requires dedicated non-production E2E Supabase credentials and explicit mutation opt-in. Do not point mutation-enabled E2E tests at the production LinguaNest project.

## Database and authentication

The repository contains versioned Supabase migrations under supabase/migrations. Before applying migrations, verify the linked project, review the migration contents, check remote migration history, and confirm the target environment. The presence of a migration file in Git does not mean it has been applied to a remote database.

For LinguaNest, the expected hosted project reference is kerjjriefofofqtlkfcx. Verify it before any hosted database operation. Authentication email templates, redirect URLs, leaked-password protection, and other production security settings are environment-specific and must be checked before public launch.

## Related documentation

- architecture.md
- database-foundation.md
- data-model.md
- authentication-and-onboarding.md
- final-submission.md
