import {randomUUID} from 'node:crypto';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';
import {getEnv} from '../../config/env.js';
import type {EmbeddingProvider} from '../../lib/providers/embeddingProvider.js';
import {generateGroundedAnswer, type GenerateGroundedAnswerDeps, type GroundedAnswerResult} from './generateGroundedAnswer.js';
import {
  retrieveContext,
  type RetrieveContextDeps,
  type RetrieveContextResult,
} from './retrieveContext.js';

export interface CreateQaResponseInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  question: string;
  sessionId?: string | null;
}

export interface CreateQaResponseResult extends GroundedAnswerResult {
  sessionId: string;
}

export interface QaSessionRecord {
  id: string;
  title: string;
}

export interface QaStore {
  createSession(input: {projectId: string; userId: string; title: string}): Promise<QaSessionRecord>;
  insertMessage(table: 'qa_messages', payload: Record<string, unknown>): Promise<void>;
}

export interface CreateQaResponseDeps extends RequireProjectAccessDeps, Partial<GenerateGroundedAnswerDeps> {
  embeddingProvider?: EmbeddingProvider;
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  retrieveContextFn?: (
    input: {projectId: string; question: string},
    deps: RetrieveContextDeps,
  ) => Promise<RetrieveContextResult>;
  generateGroundedAnswerFn?: (
    input: {question: string; contextItems: RetrieveContextResult['items']; partialContext: boolean},
    deps: GenerateGroundedAnswerDeps,
  ) => Promise<GroundedAnswerResult>;
  store?: QaStore;
  generateId?: () => string;
}

function createQaStore(requestClient: SupabaseClient): QaStore {
  return {
    async createSession(input) {
      const {data, error} = await requestClient
        .from('qa_sessions')
        .insert({
          project_id: input.projectId,
          title: input.title,
          created_by: input.userId,
        })
        .select('id,title')
        .single<QaSessionRecord>();

      if (error || !data) {
        throw new Error(`Failed to create qa session: ${error?.message ?? 'unknown error'}`);
      }

      return data;
    },
    async insertMessage(table, payload) {
      const {error} = await requestClient.from(table).insert(payload);
      if (error) {
        throw new Error(`Failed to insert ${table}: ${error.message}`);
      }
    },
  };
}

function buildSessionTitle(question: string) {
  return question.trim().slice(0, 80) || 'New QA Session';
}

function createRetrieveContextStore(requestClient: SupabaseClient): RetrieveContextDeps['store'] {
  return {
    async listEntitySnapshots(projectId) {
      const {data, error} = await requestClient
        .from('entity_snapshots')
        .select('id,project_id,entity_type,entity_id,title,content')
        .eq('project_id', projectId)
        .limit(20);

      if (error) {
        throw new Error(`Failed to load entity snapshots: ${error.message}`);
      }

      return (data ?? []).map((row) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        entityType: String(row.entity_type),
        entityId: String(row.entity_id),
        title: String(row.title ?? row.entity_id),
        content: String(row.content ?? ''),
      }));
    },
    async listDocumentChunks(projectId) {
      const {data, error} = await requestClient
        .from('document_chunks')
        .select('id,project_id,document_id,chunk_index,content,documents(filename)')
        .eq('project_id', projectId)
        .limit(30);

      if (error) {
        throw new Error(`Failed to load document chunks: ${error.message}`);
      }

      return (data ?? []).map((row) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        documentId: String(row.document_id),
        documentTitle:
          row.documents && typeof row.documents === 'object' && 'filename' in row.documents
            ? String(row.documents.filename)
            : 'Document Chunk',
        chunkIndex: Number(row.chunk_index ?? 0),
        content: String(row.content ?? ''),
      }));
    },
    async countProcessingDocuments(projectId) {
      const {count, error} = await requestClient
        .from('documents')
        .select('id', {count: 'exact', head: true})
        .eq('project_id', projectId)
        .in('status', ['uploaded', 'processing']);

      if (error) {
        throw new Error(`Failed to count processing documents: ${error.message}`);
      }

      return count ?? 0;
    },
  };
}

export async function createQaResponse(
  input: CreateQaResponseInput,
  deps: CreateQaResponseDeps = {},
): Promise<CreateQaResponseResult> {
  const question = input.question.trim();
  if (!question) {
    throw new Error('Question is required');
  }

  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const store = deps.store ?? createQaStore(access.requestClient);
  const session = input.sessionId
    ? {id: input.sessionId, title: buildSessionTitle(question)}
    : await store.createSession({
        projectId: access.project.id,
        userId: access.user.id,
        title: buildSessionTitle(question),
      });

  const retrieval = await (deps.retrieveContextFn ?? retrieveContext)(
    {
      projectId: access.project.id,
      question,
    },
    {
      store: createRetrieveContextStore(access.requestClient),
    },
  );

  const generateGroundedAnswerFn = deps.generateGroundedAnswerFn ?? generateGroundedAnswer;
  const answerDeps = deps.generateGroundedAnswerFn
    ? {chatProvider: deps.chatProvider, model: deps.model ?? 'test-model'}
    : {chatProvider: deps.chatProvider, model: deps.model ?? getEnv().chatModel};
  const generateId = deps.generateId ?? randomUUID;

  await store.insertMessage('qa_messages', {
    id: generateId(),
    session_id: session.id,
    project_id: access.project.id,
    role: 'user',
    content: question,
    citations: [],
    grounded: true,
    partial_context: retrieval.partialContext,
    created_by: access.user.id,
  });

  const answer = await generateGroundedAnswerFn(
    {
      question,
      contextItems: retrieval.items,
      partialContext: retrieval.partialContext,
    },
    answerDeps,
  );

  await store.insertMessage('qa_messages', {
    id: generateId(),
    session_id: session.id,
    project_id: access.project.id,
    role: 'assistant',
    content: answer.answer,
    citations: answer.citations,
    grounded: answer.grounded,
    partial_context: answer.partialContext,
    created_by: access.user.id,
  });

  return {
    sessionId: session.id,
    answer: answer.answer,
    grounded: answer.grounded,
    confidence: answer.confidence,
    citations: answer.citations,
    partialContext: answer.partialContext,
  };
}

