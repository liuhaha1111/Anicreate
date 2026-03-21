# Knowledge QA OpenAI Runtime Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Turn the current productized Knowledge QA flow into a real OpenAI-backed runtime with upload-triggered ingestion, embedding writes, pgvector retrieval, explicit failure states, and retry actions.

**Architecture:** Keep the current single Express backend, add a runtime provider registry for chat and embeddings, trigger ingestion explicitly after storage upload, write embeddings for both document chunks and entity snapshots, and replace heuristic-only retrieval with pgvector-first retrieval plus lightweight reranking. Preserve `mock` providers only for tests and intentional local fallback.

**Tech Stack:** React 19, TypeScript, Vitest, Express, Supabase Auth/Storage/Postgres, pgvector, OpenAI Node SDK

---

### Task 1: Wire real runtime providers and startup validation

**Files:**
- Modify: `backend/package.json`
- Modify: `backend/src/config/env.ts`
- Modify: `backend/src/config/env.test.ts`
- Modify: `backend/src/app.ts`
- Modify: `backend/src/server.ts`
- Create: `backend/src/runtime/providers.ts`
- Create: `backend/src/runtime/providers.test.ts`
- Create: `backend/src/lib/providers/openaiChatProvider.ts`
- Create: `backend/src/lib/providers/openaiEmbeddingProvider.ts`

**Step 1: Write the failing runtime tests**

Add `backend/src/runtime/providers.test.ts` with coverage that asserts:

- `CHAT_PROVIDER=openai` without `OPENAI_API_KEY` throws during runtime construction
- `EMBEDDING_PROVIDER=openai` without `OPENAI_API_KEY` throws during runtime construction
- `openai` provider settings build concrete chat and embedding provider objects
- `mock` provider settings do not require `OPENAI_API_KEY`

Extend `backend/src/config/env.test.ts` to assert `OPENAI_API_KEY` is required when any OpenAI provider is configured.

**Step 2: Run the targeted tests to verify they fail**

Run: `npm --prefix backend test -- src/config/env.test.ts src/runtime/providers.test.ts`

Expected: FAIL because runtime provider construction and OpenAI key validation do not exist yet.

**Step 3: Implement minimal provider bootstrap**

- Add `openai` to `backend/package.json`
- Extend env parsing to expose `openAiApiKey`
- Create runtime provider construction in `backend/src/runtime/providers.ts`
- Implement `openaiChatProvider.ts` and `openaiEmbeddingProvider.ts`
- Update `app.ts` and `server.ts` so server startup can inject runtime providers into routes/services

Use a shape similar to:

```ts
export interface AppRuntime {
  chatProvider?: ChatProvider;
  embeddingProvider?: EmbeddingProvider;
}
```

**Step 4: Run tests to verify they pass**

Run: `npm --prefix backend test -- src/config/env.test.ts src/runtime/providers.test.ts`

Expected: PASS

**Step 5: Verify backend build**

Run: `npm --prefix backend run build`

Expected: PASS with exit code `0`

**Step 6: Commit**

```bash
git add backend/package.json backend/src/config/env.ts backend/src/config/env.test.ts backend/src/app.ts backend/src/server.ts backend/src/runtime/providers.ts backend/src/runtime/providers.test.ts backend/src/lib/providers/openaiChatProvider.ts backend/src/lib/providers/openaiEmbeddingProvider.ts
git commit -m "feat: wire openai runtime providers"
```

### Task 2: Trigger ingestion after upload with a real process endpoint

**Files:**
- Modify: `backend/src/routes/documents.ts`
- Create: `backend/src/services/ingestion/documentProcessingStore.ts`
- Create: `backend/src/services/ingestion/triggerDocumentProcessing.ts`
- Create: `backend/src/services/ingestion/triggerDocumentProcessing.test.ts`
- Modify: `backend/src/services/ingestion/processDocumentJob.ts`
- Modify: `backend/src/services/ingestion/processDocumentJob.test.ts`

**Step 1: Write the failing ingestion-trigger tests**

Add `backend/src/services/ingestion/triggerDocumentProcessing.test.ts` that asserts:

- only project members can trigger processing
- the service finds the document's queued job and hands it to `processDocumentJob`
- missing storage objects leave the document at `uploaded` and the job at `queued`
- an already-processing job is rejected with a conflict-style error

Extend `backend/src/services/ingestion/processDocumentJob.test.ts` only if needed to cover store calls used by the concrete runner.

**Step 2: Run the targeted tests to verify they fail**

Run: `npm --prefix backend test -- src/services/ingestion/processDocumentJob.test.ts src/services/ingestion/triggerDocumentProcessing.test.ts`

Expected: FAIL because there is no concrete store or trigger orchestration service yet.

**Step 3: Implement the process endpoint and runner orchestration**

- Create a concrete Supabase-backed processing store in `documentProcessingStore.ts`
- Create `triggerDocumentProcessing.ts` to:
  - require project access
  - load the document and retryable job
  - check storage visibility
  - invoke `processDocumentJob`
  - return a `202`-style result without blocking the route until completion
- Add `POST /api/projects/:projectId/documents/:documentId/process` in `backend/src/routes/documents.ts`

Use a result shape like:

```ts
{ documentId: string; status: 'queued' | 'processing' | 'ready' | 'failed' }
```

**Step 4: Run tests to verify they pass**

Run: `npm --prefix backend test -- src/services/ingestion/processDocumentJob.test.ts src/services/ingestion/triggerDocumentProcessing.test.ts`

Expected: PASS

**Step 5: Run route-level regression**

Run: `npm --prefix backend test -- src/services/documents/createDocumentUpload.test.ts src/services/documents/listProjectDocuments.test.ts src/app.test.ts`

Expected: PASS

**Step 6: Commit**

```bash
git add backend/src/routes/documents.ts backend/src/services/ingestion/documentProcessingStore.ts backend/src/services/ingestion/triggerDocumentProcessing.ts backend/src/services/ingestion/triggerDocumentProcessing.test.ts backend/src/services/ingestion/processDocumentJob.ts backend/src/services/ingestion/processDocumentJob.test.ts
git commit -m "feat: trigger document ingestion after upload"
```

### Task 3: Write embeddings for chunks and synced project snapshots

**Files:**
- Modify: `backend/src/services/ingestion/documentProcessingStore.ts`
- Modify: `backend/src/services/ingestion/processDocumentJob.ts`
- Modify: `backend/src/services/ingestion/processDocumentJob.test.ts`
- Modify: `backend/src/services/context/upsertProjectContext.ts`
- Modify: `backend/src/services/context/upsertProjectContext.test.ts`
- Modify: `backend/src/services/context/buildEntitySnapshots.ts`

**Step 1: Write the failing embedding tests**

Extend `backend/src/services/ingestion/processDocumentJob.test.ts` to assert:

- chunk text is sent to the embedding provider in chunk order
- stored chunks include the returned vectors

Extend `backend/src/services/context/upsertProjectContext.test.ts` to assert:

- synced snapshots are embedded before being written
- embeddings stay project-scoped when stale snapshots are replaced

**Step 2: Run the targeted tests to verify they fail**

Run: `npm --prefix backend test -- src/services/ingestion/processDocumentJob.test.ts src/services/context/upsertProjectContext.test.ts`

Expected: FAIL because chunk and snapshot writes do not currently carry embeddings.

**Step 3: Implement minimal embedding writes**

- Update `processDocumentJob` so it accepts an embedding provider dependency
- Change the processing store contract from raw `string[]` chunks to structured rows:

```ts
{ chunkIndex: number; content: string; embedding: number[] }
```

- Update `upsertProjectContext` so it requests embeddings for snapshot content before upserting rows
- Keep `mock` embeddings deterministic for tests

**Step 4: Run the targeted tests to verify they pass**

Run: `npm --prefix backend test -- src/services/ingestion/processDocumentJob.test.ts src/services/context/upsertProjectContext.test.ts`

Expected: PASS

**Step 5: Run broader context and ingestion regression**

Run: `npm --prefix backend test -- src/services/context/buildEntitySnapshots.test.ts src/services/context/upsertProjectContext.test.ts src/services/ingestion/chunkText.test.ts src/services/ingestion/extractText.test.ts src/services/ingestion/processDocumentJob.test.ts`

Expected: PASS

**Step 6: Commit**

```bash
git add backend/src/services/ingestion/documentProcessingStore.ts backend/src/services/ingestion/processDocumentJob.ts backend/src/services/ingestion/processDocumentJob.test.ts backend/src/services/context/upsertProjectContext.ts backend/src/services/context/upsertProjectContext.test.ts backend/src/services/context/buildEntitySnapshots.ts
git commit -m "feat: embed ingestion chunks and project snapshots"
```

### Task 4: Replace heuristic-only retrieval with pgvector-backed search

**Files:**
- Create: `supabase/migrations/202603200001_knowledge_qa_vector_search.sql`
- Modify: `backend/src/services/qa/retrieveContext.ts`
- Modify: `backend/src/services/qa/retrieveContext.test.ts`
- Modify: `backend/src/services/qa/createQaResponse.ts`
- Modify: `backend/src/services/qa/createQaResponse.test.ts`
- Create: `backend/src/test/rls/knowledgeQaVectorSearch.test.ts`

**Step 1: Write the failing retrieval tests**

Extend `backend/src/services/qa/retrieveContext.test.ts` to assert:

- the question is embedded once per request
- vector matches for snapshots and chunks are combined before reranking
- snapshot boost still wins when vector scores are close

Add `backend/src/test/rls/knowledgeQaVectorSearch.test.ts` to verify with local Supabase that:

- vector match functions return only rows for the current project
- authenticated members cannot match vectors from another studio's project

**Step 2: Run the targeted tests to verify they fail**

Run: `npm --prefix backend test -- src/services/qa/retrieveContext.test.ts src/services/qa/createQaResponse.test.ts`

Expected: FAIL because retrieval does not embed the question or query pgvector sources.

**Step 3: Implement vector search primitives**

Create a migration that adds:

- vector search functions or RPCs for `entity_snapshots` and `document_chunks`
- any needed ivfflat/hnsw indexes for the embedding columns

Update `retrieveContext.ts` so the store contract becomes vector-oriented, for example:

```ts
matchEntitySnapshots(projectId: string, embedding: number[], limit: number)
matchDocumentChunks(projectId: string, embedding: number[], limit: number)
```

Update `createQaResponse.ts` to pass the runtime embedding provider into retrieval.

**Step 4: Reset local Supabase and rerun tests**

Run: `npx supabase db reset --local`

Run: `npm --prefix backend test -- src/services/qa/retrieveContext.test.ts src/services/qa/createQaResponse.test.ts src/test/rls/knowledgeQaVectorSearch.test.ts`

Expected: PASS

**Step 5: Run QA regression**

Run: `npm --prefix backend test -- src/services/qa/generateGroundedAnswer.test.ts src/services/qa/createQaResponse.test.ts src/services/qa/listQaSessions.test.ts src/services/qa/listQaMessages.test.ts src/app.test.ts`

Expected: PASS

**Step 6: Commit**

```bash
git add supabase/migrations/202603200001_knowledge_qa_vector_search.sql backend/src/services/qa/retrieveContext.ts backend/src/services/qa/retrieveContext.test.ts backend/src/services/qa/createQaResponse.ts backend/src/services/qa/createQaResponse.test.ts backend/src/test/rls/knowledgeQaVectorSearch.test.ts
git commit -m "feat: add pgvector retrieval for knowledge qa"
```

### Task 5: Persist explicit assistant failure states for real model calls

**Files:**
- Create: `supabase/migrations/202603200002_knowledge_qa_message_status.sql`
- Modify: `backend/src/services/qa/generateGroundedAnswer.ts`
- Modify: `backend/src/services/qa/generateGroundedAnswer.test.ts`
- Modify: `backend/src/services/qa/createQaResponse.ts`
- Modify: `backend/src/services/qa/createQaResponse.test.ts`
- Modify: `backend/src/services/qa/listQaMessages.ts`
- Modify: `backend/src/services/qa/listQaMessages.test.ts`
- Modify: `frontend/src/lib/api/qa.ts`
- Modify: `frontend/src/features/qa/KnowledgeQAWorkspace.tsx`
- Modify: `frontend/src/features/qa/qa.test.tsx`

**Step 1: Write the failing failure-state tests**

Extend backend QA tests to assert:

- user messages are persisted even when the chat provider throws
- assistant failures are stored with explicit status and failure reason
- invalid model JSON does not silently become a grounded success

Extend frontend QA tests to assert:

- a failed assistant response renders a visible failure card
- failed responses do not render fake citations

**Step 2: Run the targeted tests to verify they fail**

Run: `npm --prefix backend test -- src/services/qa/generateGroundedAnswer.test.ts src/services/qa/createQaResponse.test.ts src/services/qa/listQaMessages.test.ts`

Run: `npm --prefix frontend test -- src/features/qa/qa.test.tsx`

Expected: FAIL because QA messages have no explicit status/failure fields and frontend cannot render them.

**Step 3: Implement explicit assistant failure persistence**

- Add `status` and `failure_reason` fields to `qa_messages`
- Update backend QA services and list APIs to return those fields
- Update `generateGroundedAnswer.ts` so `mock` can still return deterministic responses in tests, but real provider failures become explicit failed assistant states
- Update frontend QA models to include:

```ts
status: 'completed' | 'failed'
failureReason: string | null
```

**Step 4: Reset Supabase and rerun tests**

Run: `npx supabase db reset --local`

Run: `npm --prefix backend test -- src/services/qa/generateGroundedAnswer.test.ts src/services/qa/createQaResponse.test.ts src/services/qa/listQaMessages.test.ts`

Run: `npm --prefix frontend test -- src/features/qa/qa.test.tsx`

Expected: PASS

**Step 5: Commit**

```bash
git add supabase/migrations/202603200002_knowledge_qa_message_status.sql backend/src/services/qa/generateGroundedAnswer.ts backend/src/services/qa/generateGroundedAnswer.test.ts backend/src/services/qa/createQaResponse.ts backend/src/services/qa/createQaResponse.test.ts backend/src/services/qa/listQaMessages.ts backend/src/services/qa/listQaMessages.test.ts frontend/src/lib/api/qa.ts frontend/src/features/qa/KnowledgeQAWorkspace.tsx frontend/src/features/qa/qa.test.tsx
git commit -m "feat: persist knowledge qa failure states"
```

### Task 6: Add document and assistant retry flows

**Files:**
- Modify: `backend/src/routes/documents.ts`
- Modify: `backend/src/routes/qa.ts`
- Create: `backend/src/services/ingestion/retryDocumentIngestion.ts`
- Create: `backend/src/services/ingestion/retryDocumentIngestion.test.ts`
- Create: `backend/src/services/qa/retryQaMessage.ts`
- Create: `backend/src/services/qa/retryQaMessage.test.ts`
- Modify: `frontend/src/lib/api/documents.ts`
- Modify: `frontend/src/lib/api/qa.ts`
- Modify: `frontend/src/features/qa/DocumentUploadPanel.tsx`
- Modify: `frontend/src/features/qa/KnowledgeQAWorkspace.tsx`
- Modify: `frontend/src/features/qa/qa.test.tsx`

**Step 1: Write the failing retry tests**

Add backend retry tests that assert:

- failed documents can be re-queued and re-processed
- non-failed documents cannot be retried arbitrarily
- failed assistant messages can be retried only by project members and only when the referenced message is retryable

Extend frontend QA tests to assert:

- a failed document shows a retry action
- a failed assistant response shows a retry action
- retrying refreshes the relevant document/message state

**Step 2: Run the targeted tests to verify they fail**

Run: `npm --prefix backend test -- src/services/ingestion/retryDocumentIngestion.test.ts src/services/qa/retryQaMessage.test.ts`

Run: `npm --prefix frontend test -- src/features/qa/qa.test.tsx`

Expected: FAIL because retry services and retry API clients do not exist.

**Step 3: Implement retry flows**

- Add `POST /api/projects/:projectId/documents/:documentId/retry`
- Add `POST /api/projects/:projectId/qa/sessions/:sessionId/messages/:messageId/retry`
- Reuse the existing ingestion and QA generation path where possible
- Add retry buttons in the document panel and message list
- Prefer creating a new assistant attempt over mutating history in place

**Step 4: Run the targeted tests to verify they pass**

Run: `npm --prefix backend test -- src/services/ingestion/retryDocumentIngestion.test.ts src/services/qa/retryQaMessage.test.ts`

Run: `npm --prefix frontend test -- src/features/qa/qa.test.tsx`

Expected: PASS

**Step 5: Commit**

```bash
git add backend/src/routes/documents.ts backend/src/routes/qa.ts backend/src/services/ingestion/retryDocumentIngestion.ts backend/src/services/ingestion/retryDocumentIngestion.test.ts backend/src/services/qa/retryQaMessage.ts backend/src/services/qa/retryQaMessage.test.ts frontend/src/lib/api/documents.ts frontend/src/lib/api/qa.ts frontend/src/features/qa/DocumentUploadPanel.tsx frontend/src/features/qa/KnowledgeQAWorkspace.tsx frontend/src/features/qa/qa.test.tsx
git commit -m "feat: add knowledge qa retry flows"
```

### Task 7: Full verification and runtime docs cleanup

**Files:**
- Modify: `frontend/README.md`
- Modify: `frontend/.env.example`
- Modify: `backend/.env.example`
- Modify: `docs/plans/2026-03-20-knowledge-qa-openai-runtime-design.md`
- Verify only

**Step 1: Update docs to match the shipped runtime**

Document:

- OpenAI environment variables
- upload -> storage -> process endpoint flow
- embedding and pgvector expectations
- retry capabilities and remaining phase limits

**Step 2: Reset Supabase and run backend test suite**

Run: `npx supabase db reset --local`

Run: `npm --prefix backend test`

Expected: PASS with zero failing tests.

**Step 3: Run frontend test suite**

Run: `npm --prefix frontend test -- --run`

Expected: PASS with zero failing tests.

**Step 4: Run production builds**

Run: `npm --prefix backend run build`

Run: `npm --prefix frontend run build`

Expected: both PASS with exit code `0`.

**Step 5: Re-check the feature checklist**

Verify:

- document upload triggers ingestion after storage upload
- runtime startup fails fast when OpenAI is configured incorrectly
- document chunks and entity snapshots both store embeddings
- retrieval is pgvector-first and project-scoped
- real OpenAI chat produces grounded QA responses
- model failures persist visible retryable assistant states
- failed documents and failed assistant responses are retryable from the UI

**Step 6: Commit**

```bash
git add frontend/README.md frontend/.env.example backend/.env.example docs/plans/2026-03-20-knowledge-qa-openai-runtime-design.md
git commit -m "docs: finalize knowledge qa openai runtime"
```
