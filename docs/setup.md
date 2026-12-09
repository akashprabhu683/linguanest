# Local setup

## Prerequisites

- Node.js 22 LTS or a newer supported LTS release
- npm
- Git
- Access to a configured Supabase project for authenticated learning features

## Install dependencies

Run from the repository root:

```bash
npm install
```

## Configure environment variables

Create the web environment file:

```bash
cp apps/web/.env.example apps/web/.env.local
```

Create the API environment file:

```bash
cp apps/api/.env.example apps/api/.env
```

On Windows PowerShell, use:

```powershell
Copy-Item apps/web/.env.example apps/web/.env.local
Copy-Item apps/api/.env.example apps/api/.env
```

Configure the variables using the Supabase project and local development settings you intend to use.

### Web application

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `VITE_API_BASE_URL` | API base path; defaults to `/api` |

### API

| Variable | Purpose |
|---|---|
| `PORT` | API port; defaults to `5000` |
| `NODE_ENV` | Runtime environment |
| `WEB_ORIGIN` | Allowed web-app origin; local default is `http://localhost:5173` |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by the API |

Never put a Supabase secret/service-role key in a `VITE_*` variable or browser-accessible environment file. Do not commit either environment file.

## Start the applications

From the repository root:

```bash
npm run dev
```

- Web application: http://localhost:5173
- API health endpoint: http://localhost:5000/api/health

The root development command starts both workspaces.

## Validate changes

Run the checks from the repository root:

```bash
npm run typecheck
npm run qa:offline
npm run build
```

The offline QA suite runs deterministic regression scripts. It does not replace authenticated browser acceptance or a test against the intended Supabase environment.

## Database and authentication

The repository contains versioned Supabase migrations under `supabase/migrations`. Before applying migrations, verify the linked Supabase project, review the migration contents, and confirm the target environment. The presence of a migration file in Git does not mean it has been applied to a remote database.

Authentication email templates, redirect URLs, leaked-password protection, and other production security settings are environment-specific. Verify these settings in the intended Supabase project before a public launch.

## Related documentation

- [Architecture](architecture.md)
- [Database Foundation](database-foundation.md)
- [Authentication and Onboarding](authentication-and-onboarding.md)
- [Data Model](data-model.md)
