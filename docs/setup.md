# Local setup

## Prerequisites
- Node.js 22+
- npm
- Git

## Install
```bash
npm install
```

## Environment
Copy `apps/web/.env.example` to `apps/web/.env.local` and `apps/api/.env.example` to `apps/api/.env`. Use the LinguaNest Supabase project URL and its publishable key. Do not use a secret/service-role key in the browser.

## Run
```bash
npm run dev
```

Web: http://localhost:5173  
API health: http://localhost:5000/api/health

## Verify
```bash
npm run typecheck
npm run build
```

The database schema and auth callback configuration are being added in the next implementation step. Do not expect sign-up or learner data persistence to work until that step is complete.
