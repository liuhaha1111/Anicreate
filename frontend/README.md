# Anicreate Frontend

This frontend now targets the productized Knowledge QA workflow instead of the original Gemini-only prototype.

## Scope

The current phase keeps most studio modules in local browser state, then syncs the active project's structured context to the backend before remote QA requests. Knowledge QA now uses:

- Supabase Auth for studio sign-in
- Supabase Storage for uploaded source files
- a TypeScript backend for project access, retrieval, session history, and grounded answers
- local project-state snapshots as a temporary read model for characters, scripts, scenes, visuals, and assets

## Prerequisites

- Node.js 20+
- npm 10+
- Docker Desktop
- Supabase CLI

## Local Setup

1. Install dependencies.
   - `npm --prefix backend install`
   - `npm --prefix frontend install`
2. Start local Supabase from the repository root.
   - `npx supabase start`
3. Copy env files and fill the values.
   - `backend/.env.example` -> `backend/.env`
   - `frontend/.env.example` -> `frontend/.env`
4. Start the backend.
   - `npm --prefix backend run dev`
5. Start the frontend.
   - `npm --prefix frontend run dev`
6. Open the Vite app URL shown in the terminal and sign in with a studio member account from your local Supabase project.

## Frontend Environment

`frontend/.env` needs:

- `VITE_SUPABASE_URL`: Supabase API URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anon key for browser auth
- `VITE_BACKEND_URL`: backend base URL, for example `http://127.0.0.1:4001`

You can get the local Supabase URL and anon key from `npx supabase status -o env`.

## Knowledge QA Flow

1. The frontend loads the authenticated studio session from Supabase.
2. The active project's local prototype state is converted into a context snapshot payload.
3. Before the first remote question, the frontend syncs that payload to `/api/projects/:projectId/context/sync`.
4. The QA workspace loads remote sessions, message history, and project documents from the backend.
5. When the user asks a question, the frontend calls `/api/projects/:projectId/qa` and renders grounded answers plus citation cards.
6. When the user uploads a document, the frontend first creates an upload target through `/api/projects/:projectId/documents`, then uploads the file to Supabase Storage.

## Supported Files

Phase 1 currently accepts:

- `pdf`
- `md`
- `txt`

## Verification

Useful commands:

- `npm --prefix frontend test -- --run`
- `npm --prefix frontend run build`
- `npm --prefix backend test`
- `npm --prefix backend run build`

## Current Phase 1 Gaps

These are still real limitations in the current codebase:

- Uploaded document metadata and storage upload are wired, but automatic ingestion job execution is not yet connected to a runtime worker, so new uploads do not become searchable without additional processing work.
- Retrieval still uses heuristic ranking over snapshots and chunks; vector embedding generation and pgvector similarity are not wired yet.
- The backend server bootstrap still needs real chat-provider wiring; without an injected provider, grounded answers fall back to a deterministic summary response.
- Retry flows for failed assistant generations and failed ingestion jobs are not implemented in the UI yet.

## Phase 1 Product Boundary

This release productizes Knowledge QA first. Projects, characters, scripts, visuals, and assets still remain local-state modules outside QA. The backend stores their synced snapshot form only for retrieval.
