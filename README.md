# LinguaNest

**Learn. Practice. Communicate.**

A full-stack language-learning platform built for the SEAD individual project.

## Stack
- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: Node.js, Express 5, TypeScript
- Database and authentication: Supabase (PostgreSQL + Supabase Auth)
- Speech: Web Speech API

## Languages
English is the default interface language. Learners choose one additional learning language: French, German, Spanish, Japanese, Korean, Tamil, Hindi, Chinese, or Arabic. Progress is tracked independently for each language.

## Repository layout
- `apps/web` — responsive student and admin web application
- `apps/api` — Express API
- `supabase` — database configuration and migrations
- `docs` — architecture, schema, setup, and testing notes

## Local setup
Requirements: Node.js 22 LTS (or newer supported LTS) and npm.

1. Install dependencies: `npm install`
2. Copy `apps/web/.env.example` to `apps/web/.env.local`.
3. Copy `apps/api/.env.example` to `apps/api/.env`.
4. Fill in the Supabase URL and publishable key. Keep secret/service-role keys server-side only.
5. Start both apps: `npm run dev`

The web app runs on port 5173 and the API on port 5000.

## Project status
Initial workspace foundation. Authentication, learning content, progress persistence, quizzes, and admin workflows will be implemented incrementally and verified before being marked complete.

## Security
- Never commit environment files or secrets.
- All exposed database tables must have Row Level Security enabled.
- Authorization must rely on trusted server-side role data, never user-editable auth metadata.
- Student data is scoped to the authenticated user.
