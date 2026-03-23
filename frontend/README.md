# Anicreate Frontend

This frontend targets the productized Knowledge QA workflow backed by Supabase and the Express runtime.

## Scope

The current phase keeps most studio modules in local browser state, then syncs the active project's structured context to the backend before remote QA requests. Knowledge QA currently uses:

- Supabase Auth for studio sign-in
- Supabase Storage for uploaded source files
- a TypeScript backend for project access, ingestion, pgvector retrieval, session history, grounded answers, and retry flows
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
4. Choose runtime providers in `backend/.env`.
   - use `openai` providers plus `OPENAI_API_KEY` for the real runtime path
   - use `mock` providers only for deterministic local fallback or tests
5. Start the backend.
   - `npm --prefix backend run dev`
6. Start the frontend.
   - `npm --prefix frontend run dev`
7. Open the Vite app URL shown in the terminal and sign in with a studio member account from your local Supabase project.

## Frontend Environment

`frontend/.env` needs:

- `VITE_SUPABASE_URL`: Supabase API URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anon key for browser auth
- `VITE_BACKEND_URL`: backend base URL, for example `http://127.0.0.1:4001`

You can get the local Supabase URL and anon key from `npx supabase status -o env`.

## Backend Runtime Environment

`backend/.env` also controls the QA runtime:

- `CHAT_PROVIDER` and `CHAT_MODEL`
- `EMBEDDING_PROVIDER` and `EMBEDDING_MODEL`
- `OPENAI_API_KEY` when either provider is `openai`

Backend startup fails fast if an OpenAI provider is configured without `OPENAI_API_KEY`.

## Knowledge QA Flow

1. The frontend loads the authenticated studio session from Supabase.
2. The active project's local prototype state is converted into a context snapshot payload.
3. Before the first remote question, the frontend syncs that payload to `/api/projects/:projectId/context/sync`.
4. The QA workspace loads remote sessions, message history, and project documents from the backend.
5. When the user uploads a document, the frontend first creates an upload target through `/api/projects/:projectId/documents`.
6. The frontend uploads the file to Supabase Storage.
7. The frontend calls `/api/projects/:projectId/documents/:documentId/process`, then refreshes `/api/projects/:projectId/documents` so the document moves through `processing`, `ready`, or `failed` server states.
8. When the user asks a question, the frontend calls `/api/projects/:projectId/qa` and renders grounded answers plus citation cards.
9. Failed documents and failed assistant responses can be retried from the QA workspace.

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

## Phase 1 Boundaries

- This release productizes Knowledge QA first. Projects, characters, scripts, visuals, and assets still remain local-state modules outside QA. The backend stores their synced snapshot form only for retrieval.
- Document ingestion runs inside the backend process when `/process` or `/retry` is called. There is no separate worker service in this phase.
- `mock` providers remain available for tests and intentional local fallback. Shared environments should use OpenAI providers.
