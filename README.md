# Anicreate

Anicreate is organized as a small monorepo around the Knowledge QA workflow.

## Layout

- `frontend/`: React + Vite studio client
- `backend/`: Express API for auth-guarded document ingestion, retrieval, and grounded QA
- `supabase/`: local Supabase configuration and SQL migrations

## Prerequisites

- Node.js 20+
- npm 10+
- Docker Desktop
- Supabase CLI

## Local Setup

1. Install dependencies.
   - `npm --prefix frontend install`
   - `npm --prefix backend install`
2. Start local Supabase from the repository root.
   - `npx supabase start`
3. Create env files.
   - `frontend/.env.example` -> `frontend/.env`
   - `backend/.env.example` -> `backend/.env`
4. Start the backend.
   - `npm --prefix backend run dev`
5. Start the frontend.
   - `npm --prefix frontend run dev`

## Verification

- `npm --prefix frontend test -- --run`
- `npm --prefix frontend run build`
- `npm --prefix backend test`
- `npm --prefix backend run build`