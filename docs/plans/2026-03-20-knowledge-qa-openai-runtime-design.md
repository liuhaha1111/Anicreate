# Knowledge QA OpenAI Runtime Design

**Date:** 2026-03-20
**Status:** Implemented in the current codebase

**Scope:** Document the shipped Knowledge QA runtime architecture: OpenAI-backed providers, upload-triggered ingestion, embedding writes, pgvector retrieval, explicit failure states, and retry flows.

## Goal

- Keep the current project-scoped QA product direction.
- Use a real backend execution path for chat and embeddings.
- Keep the single Express service and explicit upload/process flow that fit the current repository.

## Current Shipped State

- Frontend QA uses authenticated backend APIs for sessions, messages, context sync, document listing, upload targets, process calls, and retries.
- Uploaded files are stored in Supabase Storage and the frontend explicitly calls `POST /api/projects/:projectId/documents/:documentId/process` after upload.
- The backend constructs chat and embedding providers at startup from environment variables, and OpenAI configuration fails fast without `OPENAI_API_KEY`.
- Document chunks and synced entity snapshots both store embeddings.
- Retrieval embeds the question, queries project-scoped pgvector matches for snapshots and chunks, then applies lightweight reranking.
- Assistant failures are persisted with explicit `failed` status and visible retry affordances.
- Failed documents and failed assistant responses are retryable from the UI.
- `mock` providers remain available for tests and intentional local fallback.

## Runtime Architecture

The backend remains one Node.js process with three runtime layers:

1. **HTTP layer**
   - Express routes expose project-scoped document, context, session, message, and QA APIs.
2. **Runtime provider layer**
   - A central runtime registry constructs the active chat and embedding providers from environment variables at startup.
3. **Ingestion runner layer**
   - An in-process job runner executes document ingestion after explicit `/process` or `/retry` calls.

## Provider Strategy

### Supported Providers

- `openai`
- `mock`

### OpenAI Path

- Chat answers use the OpenAI chat model configured by `CHAT_MODEL`.
- Document chunks and project entity snapshots use the OpenAI embedding model configured by `EMBEDDING_MODEL`.
- If `CHAT_PROVIDER=openai` or `EMBEDDING_PROVIDER=openai` is configured without `OPENAI_API_KEY`, backend startup fails immediately.

### Mock Path

- `mock` remains available for tests and intentionally degraded local setups.
- Shared environments should use the OpenAI path instead of silently falling back to deterministic mock answers.

## Environment Model

The backend environment includes:

- `PORT`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CHAT_PROVIDER=openai|mock`
- `CHAT_MODEL`
- `EMBEDDING_PROVIDER=openai|mock`
- `EMBEDDING_MODEL`
- `OPENAI_API_KEY` when any OpenAI provider is enabled

The frontend environment remains:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_BACKEND_URL`

## Upload And Ingestion Flow

The shipped upload flow is an explicit three-step sequence:

1. Frontend calls `POST /api/projects/:projectId/documents`
   - backend creates the `documents` row
   - backend creates a `queued` ingestion job
   - backend returns `documentId + uploadTarget`
2. Frontend uploads the file directly to Supabase Storage.
3. Frontend calls `POST /api/projects/:projectId/documents/:documentId/process`
   - backend verifies project access
   - backend checks the matching storage object exists
   - backend claims the queued job and marks the document `processing`
   - backend starts the in-process ingestion runner and returns `202 Accepted`

The route does not block until ingestion completes. The frontend refreshes document state through `GET /api/projects/:projectId/documents`.

If the storage object is not visible yet, the backend returns the document to `uploaded`, returns the job to `queued`, and the client can retry later.

## Ingestion Runner Design

The ingestion runner stays intentionally narrow in scope:

- it runs for one claimed document job at a time
- it reads the storage object, extracts text, chunks content, requests embeddings, and writes chunks plus embeddings
- it marks the document `ready` and the job `succeeded` on success
- it marks both records `failed` with a short user-facing reason when processing fails

This is intentionally not a general queue service. A dedicated worker can come later if throughput requires it.

## Project Context Sync Design

The existing project context sync route remains the bridge for local studio modules.

Synced `entity_snapshots` are embedded before upsert so structured project data participates in the same retrieval system as document chunks.

## Retrieval Design

Retrieval is pgvector-first with lightweight heuristic reranking:

1. generate the embedding for the user question
2. query `entity_snapshots` for the current project ordered by vector distance
3. query `document_chunks` for the current project ordered by vector distance
4. combine both result sets
5. keep adjacent-chunk de-duplication logic
6. apply a light keyword bonus and snapshot boost for final ranking
7. cap total context size before generation

This keeps direct project facts competitive with long-form document context when relevance is close.

## Answer Generation Design

`POST /api/projects/:projectId/qa` keeps the current response shape, but now uses the configured runtime providers.

### Failure Policy

- Empty or weak evidence:
  - return a grounded insufficiency response with no fake citations
- Provider, network, or model failure:
  - store the user message
  - store an assistant failure message with explicit `failed` status and retryable failure reason
  - do not fabricate citations
- Invalid model JSON:
  - treat it as a generation failure instead of silently pretending the answer was grounded

## Retry Behavior

### Document Retry

Route:

- `POST /api/projects/:projectId/documents/:documentId/retry`

Behavior:

- allowed only for project members
- only valid for failed documents whose latest ingestion job also failed
- resets the document to `uploaded` and the job to `queued`
- reuses the normal processing flow immediately after reset

### QA Retry

Route:

- `POST /api/projects/:projectId/qa/sessions/:sessionId/messages/:messageId/retry`

Behavior:

- allowed only for project members
- only valid for retryable failed assistant messages
- reuses the original user question and current project retrieval
- appends a new assistant attempt and keeps prior failure history visible

## Frontend Behavior

Frontend changes remain limited to the Knowledge QA workspace:

- remote sessions, messages, and documents load from backend APIs
- successful storage uploads call the process endpoint and then refresh the server-backed document list
- failed documents expose retry actions
- failed assistant responses expose retry actions
- citations and `partialContext` warnings continue to render from backend responses

## Phase Boundaries

- Non-QA modules remain local-state managed. The backend stores synced snapshot rows as a retrieval read model only.
- Ingestion still runs in-process instead of through a separate worker fleet.
- OpenAI is the intended shared-environment runtime. `mock` remains for tests and intentional local fallback.
