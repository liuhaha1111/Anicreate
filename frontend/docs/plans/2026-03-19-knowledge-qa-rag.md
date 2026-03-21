# Knowledge QA RAG Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the local mock knowledge QA experience with a studio-aware, project-scoped RAG workflow backed by Supabase Auth, Storage, Postgres, and a small TypeScript backend service.

**Architecture:** Supabase owns auth, storage, relational data, vector storage, and row-level security. A new `backend/` service handles ingestion, context snapshot sync, retrieval, and grounded answer generation through provider interfaces. The existing React QA workspace is refactored to authenticate users, upload documents, sync project context, call the backend, and render citations and failure states.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, Express, Supabase, pgvector

---

### Task 1: Bootstrap the backend service and provider contracts

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/vitest.config.ts`
- Create: `backend/src/app.ts`
- Create: `backend/src/server.ts`
- Create: `backend/src/config/env.ts`
- Create: `backend/src/config/env.test.ts`
- Create: `backend/src/lib/providers/chatProvider.ts`
- Create: `backend/src/lib/providers/embeddingProvider.ts`

**Step 1: Write the failing env test**

Add `backend/src/config/env.test.ts` that asserts required server variables are validated and that unsupported provider names are rejected.

**Step 2: Run test to verify it fails**

Run: `npm --prefix backend test -- src/config/env.test.ts`

Expected: FAIL because the backend package and env parser do not exist yet.

**Step 3: Write minimal backend bootstrap**

Add the backend package, Vitest config, `env.ts`, provider interfaces, and a minimal Express app entrypoint that can start without wiring business routes yet.

**Step 4: Run test to verify it passes**

Run: `npm --prefix backend test -- src/config/env.test.ts`

Expected: PASS

**Step 5: Verify the backend build**

Run: `npm --prefix backend run build`

Expected: PASS with exit code `0`

**Step 6: Commit**

Run:

```bash
git add backend/package.json backend/tsconfig.json backend/vitest.config.ts backend/src/app.ts backend/src/server.ts backend/src/config/env.ts backend/src/config/env.test.ts backend/src/lib/providers/chatProvider.ts backend/src/lib/providers/embeddingProvider.ts
git commit -m "feat: scaffold knowledge qa backend"
```

### Task 2: Create Supabase schema, storage, and RLS for QA

**Files:**
- Create: `supabase/config.toml`
- Create: `supabase/migrations/202603190001_knowledge_qa_schema.sql`
- Create: `backend/src/test/rls/knowledgeQaRls.test.ts`

**Step 1: Write the failing integration test**

Add `backend/src/test/rls/knowledgeQaRls.test.ts` that verifies:

- studio members can read only their own projects
- documents and QA sessions are isolated by project membership
- unauthorized users cannot insert or select rows from another studio

**Step 2: Run test to verify it fails**

Run: `npx supabase start`

Run: `npm --prefix backend test -- src/test/rls/knowledgeQaRls.test.ts`

Expected: FAIL because the local Supabase project and tables do not exist yet.

**Step 3: Write the schema and policies**

Implement a migration with:

- `studios`
- `studio_members`
- `projects`
- `documents`
- `document_chunks`
- `entity_snapshots`
- `qa_sessions`
- `qa_messages`
- `ingestion_jobs`
- `pgvector` extension
- storage bucket for QA documents
- RLS policies driven by studio membership

**Step 4: Reset local Supabase and rerun the test**

Run: `npx supabase db reset --local`

Run: `npm --prefix backend test -- src/test/rls/knowledgeQaRls.test.ts`

Expected: PASS

**Step 5: Commit**

Run:

```bash
git add supabase/config.toml supabase/migrations/202603190001_knowledge_qa_schema.sql backend/src/test/rls/knowledgeQaRls.test.ts
git commit -m "feat: add knowledge qa schema and rls"
```

### Task 3: Add backend access helpers and project auth enforcement

**Files:**
- Create: `backend/src/lib/supabase/adminClient.ts`
- Create: `backend/src/lib/supabase/requestClient.ts`
- Create: `backend/src/lib/auth/requireUser.ts`
- Create: `backend/src/lib/auth/requireProjectAccess.ts`
- Create: `backend/src/lib/auth/requireProjectAccess.test.ts`
- Modify: `backend/src/app.ts`

**Step 1: Write the failing auth helper test**

Add `backend/src/lib/auth/requireProjectAccess.test.ts` to assert that:

- a valid member gets project access
- a non-member is rejected
- a user from another studio is rejected

**Step 2: Run test to verify it fails**

Run: `npm --prefix backend test -- src/lib/auth/requireProjectAccess.test.ts`

Expected: FAIL because request-scoped Supabase helpers and auth guards do not exist.

**Step 3: Write minimal implementation**

Implement admin and request clients plus auth helpers that:

- extract the session user
- resolve studio membership
- reject requests outside the project membership boundary

**Step 4: Run test to verify it passes**

Run: `npm --prefix backend test -- src/lib/auth/requireProjectAccess.test.ts`

Expected: PASS

**Step 5: Commit**

Run:

```bash
git add backend/src/lib/supabase/adminClient.ts backend/src/lib/supabase/requestClient.ts backend/src/lib/auth/requireUser.ts backend/src/lib/auth/requireProjectAccess.ts backend/src/lib/auth/requireProjectAccess.test.ts backend/src/app.ts
git commit -m "feat: add project access helpers"
```

### Task 4: Implement document upload creation and ingestion jobs

**Files:**
- Create: `backend/src/routes/documents.ts`
- Create: `backend/src/services/documents/createDocumentUpload.ts`
- Create: `backend/src/services/documents/createDocumentUpload.test.ts`
- Create: `backend/src/services/ingestion/extractText.ts`
- Create: `backend/src/services/ingestion/chunkText.ts`
- Create: `backend/src/services/ingestion/chunkText.test.ts`
- Create: `backend/src/services/ingestion/processDocumentJob.ts`
- Create: `backend/src/services/ingestion/processDocumentJob.test.ts`
- Modify: `backend/src/app.ts`

**Step 1: Write the failing upload service test**

Add `backend/src/services/documents/createDocumentUpload.test.ts` that asserts:

- only `pdf`, `md`, and `txt` are accepted
- upload creation stores a `documents` row and `ingestion_jobs` row
- the returned payload includes the document id and upload target metadata

**Step 2: Run test to verify it fails**

Run: `npm --prefix backend test -- src/services/documents/createDocumentUpload.test.ts`

Expected: FAIL because the route and service do not exist.

**Step 3: Implement upload creation**

Create the document route and service that validate file metadata, verify membership, create document records, and prepare storage uploads.

**Step 4: Write the failing ingestion test**

Add `backend/src/services/ingestion/processDocumentJob.test.ts` and `backend/src/services/ingestion/chunkText.test.ts` that assert:

- markdown and text are chunked deterministically
- PDF extraction feeds the same chunker path
- successful processing writes chunks and marks the document `ready`
- failures mark the document and job `failed`

**Step 5: Run the ingestion tests to verify they fail**

Run: `npm --prefix backend test -- src/services/ingestion/chunkText.test.ts src/services/ingestion/processDocumentJob.test.ts`

Expected: FAIL

**Step 6: Implement minimal ingestion pipeline**

Add extraction, chunking, and job-processing services with a conservative first-pass chunking strategy and clear status transitions.

**Step 7: Run tests to verify they pass**

Run: `npm --prefix backend test -- src/services/documents/createDocumentUpload.test.ts src/services/ingestion/chunkText.test.ts src/services/ingestion/processDocumentJob.test.ts`

Expected: PASS

**Step 8: Commit**

Run:

```bash
git add backend/src/routes/documents.ts backend/src/services/documents/createDocumentUpload.ts backend/src/services/documents/createDocumentUpload.test.ts backend/src/services/ingestion/extractText.ts backend/src/services/ingestion/chunkText.ts backend/src/services/ingestion/chunkText.test.ts backend/src/services/ingestion/processDocumentJob.ts backend/src/services/ingestion/processDocumentJob.test.ts backend/src/app.ts
git commit -m "feat: add document ingestion pipeline"
```

### Task 5: Implement project context snapshot sync for local prototype data

**Files:**
- Create: `backend/src/routes/context.ts`
- Create: `backend/src/services/context/buildEntitySnapshots.ts`
- Create: `backend/src/services/context/buildEntitySnapshots.test.ts`
- Create: `backend/src/services/context/upsertProjectContext.ts`
- Create: `backend/src/services/context/upsertProjectContext.test.ts`
- Modify: `backend/src/app.ts`

**Step 1: Write the failing snapshot builder test**

Add `backend/src/services/context/buildEntitySnapshots.test.ts` that asserts a payload containing a project, characters, scripts, scenes, visuals, and assets is normalized into stable `entity_snapshots` rows with searchable text and metadata.

**Step 2: Run test to verify it fails**

Run: `npm --prefix backend test -- src/services/context/buildEntitySnapshots.test.ts`

Expected: FAIL because the snapshot builder does not exist.

**Step 3: Implement the snapshot builder**

Add logic that converts each supported entity into a normalized retrieval document with:

- stable synthetic snapshot id
- entity type
- project id
- title
- body text
- metadata JSON

**Step 4: Write the failing upsert service test**

Add `backend/src/services/context/upsertProjectContext.test.ts` to assert:

- syncing a project replaces stale snapshots for the same project
- syncing one project does not touch another project's snapshots
- users without project access are rejected

**Step 5: Run test to verify it fails**

Run: `npm --prefix backend test -- src/services/context/upsertProjectContext.test.ts`

Expected: FAIL

**Step 6: Implement the sync route and upsert service**

Create a project context sync endpoint that validates the payload, enforces membership, rebuilds snapshots for one project, and writes them transactionally.

**Step 7: Run tests to verify they pass**

Run: `npm --prefix backend test -- src/services/context/buildEntitySnapshots.test.ts src/services/context/upsertProjectContext.test.ts`

Expected: PASS

**Step 8: Commit**

Run:

```bash
git add backend/src/routes/context.ts backend/src/services/context/buildEntitySnapshots.ts backend/src/services/context/buildEntitySnapshots.test.ts backend/src/services/context/upsertProjectContext.ts backend/src/services/context/upsertProjectContext.test.ts backend/src/app.ts
git commit -m "feat: add project context snapshot sync"
```

### Task 6: Implement retrieval, grounded answer generation, and citations

**Files:**
- Create: `backend/src/routes/qa.ts`
- Create: `backend/src/services/qa/retrieveContext.ts`
- Create: `backend/src/services/qa/retrieveContext.test.ts`
- Create: `backend/src/services/qa/buildPrompt.ts`
- Create: `backend/src/services/qa/generateGroundedAnswer.ts`
- Create: `backend/src/services/qa/generateGroundedAnswer.test.ts`
- Create: `backend/src/services/qa/createQaResponse.ts`
- Create: `backend/src/services/qa/createQaResponse.test.ts`
- Modify: `backend/src/app.ts`

**Step 1: Write the failing retrieval test**

Add `backend/src/services/qa/retrieveContext.test.ts` that asserts:

- only the current project's chunks and snapshots are retrieved
- duplicate or adjacent chunks are de-duplicated
- the result caps total context size
- entity snapshots rank ahead of long document chunks when scores are close

**Step 2: Run test to verify it fails**

Run: `npm --prefix backend test -- src/services/qa/retrieveContext.test.ts`

Expected: FAIL because retrieval orchestration does not exist.

**Step 3: Implement minimal retrieval**

Create the retrieval service with project filtering, hybrid ranking inputs, de-duplication, and context caps.

**Step 4: Write the failing answer-generation test**

Add `backend/src/services/qa/generateGroundedAnswer.test.ts` and `backend/src/services/qa/createQaResponse.test.ts` that assert:

- model output is normalized into `{answer, grounded, confidence, citations, partialContext}`
- empty evidence yields an insufficiency response without fake citations
- successful responses persist user and assistant messages with citation payloads

**Step 5: Run test to verify it fails**

Run: `npm --prefix backend test -- src/services/qa/generateGroundedAnswer.test.ts src/services/qa/createQaResponse.test.ts`

Expected: FAIL

**Step 6: Implement answer generation**

Add the QA route, prompt builder, provider call wrapper, response normalizer, and persistence flow for sessions and messages.

**Step 7: Run tests to verify they pass**

Run: `npm --prefix backend test -- src/services/qa/retrieveContext.test.ts src/services/qa/generateGroundedAnswer.test.ts src/services/qa/createQaResponse.test.ts`

Expected: PASS

**Step 8: Commit**

Run:

```bash
git add backend/src/routes/qa.ts backend/src/services/qa/retrieveContext.ts backend/src/services/qa/retrieveContext.test.ts backend/src/services/qa/buildPrompt.ts backend/src/services/qa/generateGroundedAnswer.ts backend/src/services/qa/generateGroundedAnswer.test.ts backend/src/services/qa/createQaResponse.ts backend/src/services/qa/createQaResponse.test.ts backend/src/app.ts
git commit -m "feat: add grounded qa api"
```

### Task 7: Add frontend auth and remote QA API clients

**Files:**
- Create: `frontend/src/auth/AuthProvider.tsx`
- Create: `frontend/src/auth/auth.test.tsx`
- Create: `frontend/src/lib/supabase/client.ts`
- Create: `frontend/src/lib/api/http.ts`
- Create: `frontend/src/lib/api/qa.ts`
- Create: `frontend/src/lib/api/documents.ts`
- Create: `frontend/src/lib/api/context.ts`
- Modify: `frontend/src/main.tsx`
- Modify: `frontend/src/App.tsx`

**Step 1: Write the failing auth provider test**

Add `frontend/src/auth/auth.test.tsx` that asserts:

- the app renders a signed-out state when there is no Supabase session
- authenticated state provides access to the QA workspace
- API requests can read the session token from the auth provider

**Step 2: Run test to verify it fails**

Run: `npm --prefix frontend test -- src/auth/auth.test.tsx`

Expected: FAIL because auth bootstrap and API clients do not exist.

**Step 3: Implement minimal auth bootstrap**

Add a Supabase browser client, auth provider, and HTTP wrapper that sends authenticated requests to the backend.

**Step 4: Run test to verify it passes**

Run: `npm --prefix frontend test -- src/auth/auth.test.tsx`

Expected: PASS

**Step 5: Commit**

Run:

```bash
git add frontend/src/auth/AuthProvider.tsx frontend/src/auth/auth.test.tsx frontend/src/lib/supabase/client.ts frontend/src/lib/api/http.ts frontend/src/lib/api/qa.ts frontend/src/lib/api/documents.ts frontend/src/lib/api/context.ts frontend/src/main.tsx frontend/src/App.tsx
git commit -m "feat: add frontend auth and qa api clients"
```

### Task 8: Replace the local QA prototype with real documents, sessions, and citations

**Files:**
- Create: `frontend/src/features/qa/DocumentUploadPanel.tsx`
- Create: `frontend/src/features/qa/CitationList.tsx`
- Create: `frontend/src/features/qa/useProjectContextSync.ts`
- Modify: `frontend/src/features/qa/KnowledgeQAWorkspace.tsx`
- Modify: `frontend/src/features/qa/qa.test.tsx`

**Step 1: Write the failing QA UI test**

Add `frontend/src/features/qa/qa.test.tsx` coverage that asserts:

- the workspace loads remote sessions instead of local mock replies
- uploading a document shows `uploaded`, `processing`, `ready`, and `failed` states
- asking a question renders citation cards from the backend response
- insufficient evidence renders a grounded insufficiency message
- context sync is triggered for the active project before the first remote question

**Step 2: Run test to verify it fails**

Run: `npm --prefix frontend test -- src/features/qa/qa.test.tsx`

Expected: FAIL because the UI still uses the local `buildAssistantReply` mock flow.

**Step 3: Implement the real QA workspace**

Refactor `KnowledgeQAWorkspace.tsx` to:

- fetch remote sessions and messages
- upload documents and poll or refresh statuses
- call the project context sync hook
- send questions to the backend
- render citations and partial-context warnings
- expose retry actions for failed assistant responses and failed ingestion jobs

**Step 4: Run test to verify it passes**

Run: `npm --prefix frontend test -- src/features/qa/qa.test.tsx`

Expected: PASS

**Step 5: Commit**

Run:

```bash
git add frontend/src/features/qa/DocumentUploadPanel.tsx frontend/src/features/qa/CitationList.tsx frontend/src/features/qa/useProjectContextSync.ts frontend/src/features/qa/KnowledgeQAWorkspace.tsx frontend/src/features/qa/qa.test.tsx
git commit -m "feat: replace mock qa with grounded rag flow"
```

### Task 9: Full verification and documentation cleanup

**Files:**
- Modify: `frontend/README.md`
- Modify: `frontend/.env.example`
- Create: `backend/.env.example`
- Verify only

**Step 1: Update runbook docs**

Replace prototype-specific README content with setup instructions for:

- Supabase local start
- backend env vars
- frontend env vars
- document ingestion flow
- QA feature limitations for Phase 1

**Step 2: Run the backend test suite**

Run: `npm --prefix backend test`

Expected: PASS with zero failing tests.

**Step 3: Run the frontend test suite**

Run: `npm --prefix frontend test -- --run`

Expected: PASS with zero failing tests.

**Step 4: Run the backend production build**

Run: `npm --prefix backend run build`

Expected: PASS with exit code `0`.

**Step 5: Run the frontend production build**

Run: `npm --prefix frontend run build`

Expected: PASS with exit code `0`.

**Step 6: Re-check the feature checklist**

Verify:

- auth gates QA access by membership
- documents upload and index per project
- project context sync writes `entity_snapshots`
- retrieval is project-scoped
- grounded answers include citations
- insufficient evidence does not produce fake claims
- failed ingestion and failed answer states are visible and retryable

**Step 7: Commit**

Run:

```bash
git add frontend/README.md frontend/.env.example backend/.env.example
git commit -m "docs: finalize knowledge qa rag setup"
```
