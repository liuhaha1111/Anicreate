# Knowledge QA OpenAI Runtime Design

**Date:** 2026-03-20

**Scope:** Upgrade the productized Knowledge QA flow from the current retrieval-shaped prototype into a real backend runtime that performs document ingestion, embedding generation, pgvector retrieval, and grounded OpenAI answers.

## Goal

- Keep the current project-scoped QA product direction.
- Replace the remaining mock-style runtime gaps with a real backend execution path.
- Prioritize a working vertical slice over introducing more infrastructure than the current phase needs.

## Current State

- Frontend QA already uses authenticated backend APIs for sessions, messages, context sync, and document upload targets.
- Uploaded files are stored in Supabase Storage, but ingestion is not triggered automatically after upload.
- The backend defines provider interfaces for chat and embeddings, but runtime provider wiring is not implemented.
- `document_chunks.embedding` and `entity_snapshots.embedding` exist in schema, but embeddings are not being generated or queried.
- Retrieval is still heuristic keyword ranking with optional semantic score fields, not true pgvector search.
- Failed ingestion and failed assistant generation do not yet expose retry actions in the UI.

## Product Direction

This phase will optimize for a real, shippable backend path:

- `OpenAI` is the only real provider path for both chat and embeddings.
- `mock` remains available only for tests and local fallback scenarios.
- The service remains a single Express process.
- Ingestion is triggered explicitly after upload rather than introducing a separate worker service in this phase.

## Chosen Runtime Architecture

The backend remains one Node.js process with three runtime layers:

1. **HTTP layer**
   - Express routes continue to expose project-scoped document, context, session, message, and QA APIs.
2. **Runtime provider layer**
   - A central runtime registry constructs the active chat and embedding providers from environment variables at startup.
3. **Ingestion runner layer**
   - A small in-process job runner executes one document ingestion job at a time on demand for a specific document.

This keeps the architecture aligned with the current repository while removing the fake runtime gaps.

## Provider Strategy

### Supported Providers

- `openai`
- `mock`

### OpenAI Path

- Chat answers use an OpenAI chat model configured by `CHAT_MODEL`.
- Document chunks and project entity snapshots use an OpenAI embedding model configured by `EMBEDDING_MODEL`.
- If `CHAT_PROVIDER=openai` or `EMBEDDING_PROVIDER=openai` is configured without `OPENAI_API_KEY`, backend startup must fail immediately.

### Mock Path

- `mock` stays available only for tests and intentionally degraded local setups.
- Real runtime fallback behavior should not silently masquerade as model success when `openai` is configured.

## Environment Model

The backend environment remains mostly compatible with the current env parser and adds one required real-provider secret:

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

The upload flow becomes an explicit three-step sequence:

1. Frontend calls `POST /api/projects/:projectId/documents`
   - backend creates the `documents` row
   - backend creates a `queued` ingestion job
   - backend returns `documentId + uploadTarget`
2. Frontend uploads the file directly to Supabase Storage
3. Frontend calls `POST /api/projects/:projectId/documents/:documentId/process`
   - backend verifies project access
   - backend checks the matching storage object exists
   - backend triggers the in-process ingestion runner
   - route returns `202 Accepted`

The route does not block until ingestion completes. The frontend continues to refresh document state through `GET /api/projects/:projectId/documents`.

## Ingestion Runner Design

The ingestion runner is intentionally narrow in scope:

- It runs only for one document at a time, triggered by the process endpoint.
- It loads the newest `queued` or retryable job for that document.
- It updates job/document state atomically to `processing`.
- It reads the storage object, extracts text, chunks content, requests embeddings, and writes chunks plus embeddings.
- It marks the document `ready` and job `succeeded` on success.
- If the storage object is still missing, it returns the document to `uploaded` and the job to `queued`.
- If a real processing failure happens, it marks both records `failed` with a short user-facing error message.

This design is intentionally not a general queue system. A dedicated worker can come later if throughput requires it.

## Project Context Sync Design

The existing project context sync route remains the bridge for local studio modules.

The main change in this phase:

- synced `entity_snapshots` are no longer just text rows
- the sync process also generates embeddings and stores them in `entity_snapshots.embedding`

This keeps structured project data in the same retrieval system as document chunks without needing a full CRUD backend migration.

## Retrieval Design

Retrieval becomes **pgvector-first with lightweight heuristic reranking**:

1. generate the embedding for the user question
2. query `entity_snapshots` for the current project ordered by vector distance
3. query `document_chunks` for the current project ordered by vector distance
4. combine both result sets
5. keep the current de-duplication logic for adjacent chunks
6. apply a light keyword bonus and snapshot boost for final ranking
7. cap total context size before generation

This preserves the existing product preference that direct project facts should win over long-form document noise when relevance is similar.

## Answer Generation Design

`POST /api/projects/:projectId/qa` keeps the current shape, but behavior changes:

- real runtime uses the configured OpenAI chat provider
- grounded answers are expected to come from model output, not deterministic local fallback
- if the model call fails, the backend should persist a clear failed assistant state instead of inventing a grounded answer
- insufficiency responses remain valid when retrieval evidence is weak or empty

### Failure Policy

- Empty or weak evidence:
  - return a grounded insufficiency response with no fake citations
- Provider/network/model failure:
  - store the user message
  - store an assistant failure message that is visibly retryable
  - do not fabricate citations
- Invalid model JSON:
  - treat as a generation failure or explicit ungrounded response
  - do not silently pretend the answer was properly grounded

## Retry Design

Retry is added after the real runtime path is stable.

### Document Retry

New route:

- `POST /api/projects/:projectId/documents/:documentId/retry`

Behavior:

- allowed only for project members
- creates or reuses a retryable ingestion job
- resets failure fields
- triggers processing again

### QA Retry

New route:

- `POST /api/projects/:projectId/qa/sessions/:sessionId/messages/:messageId/retry`

Behavior:

- allowed only for project members
- only works for retryable failed assistant messages
- reuses the original user question and current project retrieval
- writes a new assistant response attempt or updates the failed placeholder according to the chosen persistence model

For this phase, the simplest acceptable model is to create a new assistant message attempt and leave historical failure messages visible.

## Frontend Behavior

Frontend changes stay limited to the Knowledge QA workspace:

- after a successful storage upload, call the new process endpoint
- refresh document list so status moves from `uploaded` to `processing` to `ready|failed`
- expose retry actions for failed documents
- expose retry actions for failed assistant responses
- keep context sync before the first question
- continue rendering citations and `partialContext` warnings

The rest of the frontend remains local-state driven in this phase.

## Testing Strategy

The work is implemented in four TDD batches:

1. **Upload-to-ingestion trigger**
   - failing tests for the new document process endpoint and runner orchestration
2. **Runtime providers**
   - failing env/runtime tests for OpenAI and mock provider construction
3. **Embedding + pgvector retrieval**
   - failing tests for embedding writes and vector-ranked retrieval
4. **Retry flows**
   - failing tests for retryable document and assistant failures across backend and frontend

Each batch should verify:

- targeted tests first
- then broader backend/frontend regression
- then production build where relevant

## Risks And Mitigations

- **Risk:** upload-triggered processing races storage consistency
  **Mitigation:** keep the current `uploaded -> queued` fallback when the storage object is not visible yet.

- **Risk:** OpenAI output shape breaks citation rendering
  **Mitigation:** validate response JSON strictly and fail visibly when invalid.

- **Risk:** vector retrieval increases implementation complexity
  **Mitigation:** keep current heuristics as a final rerank layer instead of replacing everything at once.

- **Risk:** retries hide historical failures
  **Mitigation:** preserve failed states explicitly in stored records and make retry behavior auditable.

## Recommendation

Implement in this exact order:

1. upload success triggers ingestion
2. server startup wires real OpenAI providers
3. embedding generation and pgvector retrieval replace heuristic-only retrieval
4. retry flows complete the operator UX

That order maximizes delivered product value early and keeps each stage independently testable.
