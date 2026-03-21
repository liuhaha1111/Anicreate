# Knowledge QA RAG Design

**Date:** 2026-03-19

**Scope:** Productize the knowledge QA module with Supabase-backed auth, project-scoped document ingestion, vector retrieval, and grounded answers with citations.

## Goals

- Replace the local mock QA flow with a real, project-scoped retrieval system.
- Support studio multi-user access with project-level isolation.
- Let users ask questions against:
  - project structured context
  - uploaded project documents
- Return answers with explicit citations instead of ungrounded prose.
- Keep the first release small enough to ship without migrating every existing module to a full backend CRUD stack.

## Non-Goals

- Cross-project or cross-studio QA
- OCR for scanned files
- PPTX, DOCX, XLSX, or image understanding
- Full backend migration for characters, scripts, visuals, and assets
- Advanced agent workflows, tool calling, or multi-step planning during QA
- Fine-grained per-document ACLs beyond project membership

## Current State

- The current repository is a frontend-only prototype under `frontend/`.
- App data is stored in `localStorage`.
- The knowledge QA screen generates assistant replies from a local string template rather than retrieval or model output.
- There is no existing Supabase project structure, backend service, auth, storage, or vector index in the repository.

## Chosen Architecture

The first productized QA release uses **Supabase + a small TypeScript backend service**.

- **Supabase** owns:
  - authentication
  - relational data
  - storage for uploaded files
  - `pgvector` storage for retrieval chunks
  - row-level security
- **Backend service** owns:
  - document ingestion orchestration
  - text extraction and chunking
  - embedding generation
  - context snapshot ingestion from the frontend prototype state
  - retrieval, prompt construction, and answer generation

This avoids forcing long-running ingestion and retrieval orchestration into the frontend while still keeping infrastructure light.

## Product Assumption For Phase 1

The QA system is productized first. The rest of the prototype remains local for now.

To make project data queryable without migrating every existing module to remote CRUD immediately, Phase 1 introduces a **project context sync bridge**:

- the frontend sends the current project's structured state to the backend
- the backend normalizes it into `entity_snapshots`
- retrieval uses `entity_snapshots` alongside uploaded document chunks

This keeps scope tractable while preserving the user's requirement that QA can answer from project data plus uploaded documents.

## Access Model

The security model is:

- `studios`
- `studio_members`
- `projects`

Every project belongs to one studio. Every user accesses data through a studio membership. Document, session, chunk, and snapshot records are all scoped by `studio_id` and `project_id`.

The frontend never decides access by itself. The backend and Supabase RLS enforce membership.

## Core Data Model

### Relational Tables

- `studios`
  - base workspace record
- `studio_members`
  - user-to-studio membership
  - role examples: `owner`, `editor`, `viewer`
- `projects`
  - project metadata for routing and access control
- `documents`
  - uploaded file metadata
  - status, storage path, content summary, failure reason
- `document_chunks`
  - normalized text chunks and embeddings
- `entity_snapshots`
  - normalized project context generated from structured frontend state
- `qa_sessions`
  - project-scoped conversations
- `qa_messages`
  - user and assistant messages plus citation payloads
- `ingestion_jobs`
  - document processing lifecycle and retry state

### Storage Layout

Files are stored in a Supabase Storage bucket under:

`studio_id/project_id/document_id/<filename>`

That path makes cleanup, traceability, and authorization easier.

## Document Ingestion Flow

1. User uploads a supported file from the QA area.
2. Backend verifies project membership and creates:
   - a `documents` record with status `uploaded`
   - an `ingestion_jobs` record
3. Backend returns a signed upload target or performs the upload server-side.
4. Worker picks the job and:
   - fetches the file
   - extracts text
   - normalizes whitespace and metadata
   - chunks content
   - requests embeddings
   - writes `document_chunks`
   - marks the document `ready`
5. If any step fails:
   - document becomes `failed`
   - job stores a short error summary
   - the frontend can surface a retry action

### Supported File Types In Phase 1

- `pdf`
- `md`
- `txt`

## Project Context Snapshot Sync

Because the rest of the prototype still runs on local state, QA needs a bridge for structured context.

The frontend sends a project-scoped payload containing:

- project metadata
- characters
- scripts
- scenes
- visuals
- assets

The backend converts each entity into a normalized searchable record in `entity_snapshots`.

This sync is one-way in Phase 1:

- frontend state remains the source of truth for those modules
- backend snapshots are the retrieval read model

Later phases can replace this bridge once those modules move to server-authoritative data.

## Retrieval Strategy

The QA API uses **project-filtered hybrid retrieval**:

1. enforce `studio_id` and `project_id`
2. retrieve from `entity_snapshots`
3. retrieve from `document_chunks`
4. combine vector similarity with keyword matching
5. de-duplicate overlapping chunks
6. cap total context size before generation

`entity_snapshots` receive a slightly higher default weight than long-form document chunks so direct project facts are easier to recover.

## Answer Strategy

The answer policy is **retrieval-first with constrained summarization**:

- answer from retrieved material whenever evidence exists
- summarize and connect evidence across sources when needed
- do not invent citations
- if evidence is insufficient, clearly say the project materials are insufficient

The model output contract is structured:

- `answer`
- `grounded`
- `confidence`
- `citations`
- `partial_context`

This keeps the frontend rendering stable and supports future auditing.

## QA Request Flow

1. Frontend sends `project_id`, optional `session_id`, and the user question.
2. Backend verifies membership.
3. Backend creates or reuses the session.
4. Backend retrieves relevant `entity_snapshots` and `document_chunks`.
5. Backend builds a grounded prompt with project rules.
6. Backend calls the configured chat model.
7. Backend stores:
   - user message
   - assistant message
   - citation payload
   - grounded metadata
8. Frontend renders the answer and source cards.

If there are still documents processing, `partial_context` is returned so the UI can warn that the result may be incomplete.

## Frontend Changes

The QA module changes from a static local prototype to a networked workspace.

Phase 1 frontend changes include:

- Supabase auth bootstrap
- project-aware remote QA client
- session list backed by backend data
- document upload panel and ingestion status list
- grounded answer rendering with citation cards
- retry flow for failed answers and failed document indexing
- project context sync before or during QA usage

The rest of the prototype can continue using local state in this phase.

## Backend Service Responsibilities

The backend service exposes:

- auth-aware request handling
- document upload and ingestion endpoints
- project context sync endpoint
- session and message endpoints
- answer generation endpoint

It also defines provider abstractions for:

- embeddings
- chat completions

This keeps the implementation swappable without changing business logic.

## Failure Handling

### Ingestion

- `uploaded` -> `processing` -> `ready`
- `uploaded` -> `processing` -> `failed`

Failed jobs keep a short, user-readable failure reason.

### QA Generation

- store the user message even if the assistant call fails
- mark the assistant response as failed or retryable
- allow a retry action in the UI
- never show fabricated citations on failure

### Retrieval Gaps

If retrieval returns weak or empty context:

- answer with an explicit insufficiency message
- keep citations empty or minimal
- avoid unsupported advice disguised as grounded project knowledge

## Rollout Plan

### Phase 1

- Supabase schema, auth, storage, and RLS
- backend ingestion pipeline
- backend retrieval and answer generation
- frontend auth, uploads, sessions, citations
- one-way project context sync bridge

### Phase 2

- move project entities to backend source-of-truth tables
- replace snapshot bridge with direct retrieval from persisted records
- expand file type support

## Risks And Mitigations

- **Risk:** QA answers drift from the live frontend state.
  **Mitigation:** sync project context snapshots on QA entry and after relevant local mutations.

- **Risk:** long or noisy documents reduce answer quality.
  **Mitigation:** chunk aggressively, deduplicate adjacent chunks, and rebalance `entity_snapshots` over long documents.

- **Risk:** first release becomes blocked on full backend migration.
  **Mitigation:** use the snapshot bridge as an intentional interim read model.

- **Risk:** multi-user access leaks project data.
  **Mitigation:** enforce `studio_id` and `project_id` in both backend access helpers and Supabase RLS.

- **Risk:** model output breaks the UI contract.
  **Mitigation:** validate provider output into a structured response shape before persistence.
