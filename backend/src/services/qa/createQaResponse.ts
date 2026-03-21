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

export type QaMessageStatus = 'completed' | 'failed';

const FAILED_ASSISTANT_ANSWER = 'The grounded answer could not be generated right now. Please try again.';

export interface CreateQaResponseInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  question: string;
  sessionId?: string | null;
}

export interface CreateQaResponseResult extends GroundedAnswerResult {
  sessionId: string;
  status: QaMessageStatus;
  failureReason: string | null;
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
    async matchEntitySnapshots(projectId, embedding, limit) {
      const {data, error} = await requestClient.rpc('match_entity_snapshots', {
        target_project_id: projectId,
        query_embedding: embedding,
        match_count: limit,
      });

      if (error) {
        throw new Error(`Failed to match entity snapshots: ${error.message}`);
      }

      return (data ?? []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        entityType: String(row.entity_type),
        entityId: String(row.entity_id),
        title: String(row.title ?? row.entity_id),
        content: String(row.content ?? ''),
        semanticScore: Number(row.semantic_score ?? 0),
      }));
    },
    async matchDocumentChunks(projectId, embedding, limit) {
      const {data, error} = await requestClient.rpc('match_document_chunks', {
        target_project_id: projectId,
        query_embedding: embedding,
        match_count: limit,
      });

      if (error) {
        throw new Error(`Failed to match document chunks: ${error.message}`);
      }

      return (data ?? []).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        documentId: String(row.document_id),
        documentTitle: String(row.document_title ?? 'Document Chunk'),
        chunkIndex: Number(row.chunk_index ?? 0),
        content: String(row.content ?? ''),
        semanticScore: Number(row.semantic_score ?? 0),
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

function buildFailedAssistantResponse(sessionId: string, partialContext: boolean, error: unknown): CreateQaResponseResult {
  const failureReason = error instanceof Error && error.message.trim()
    ? error.message.trim()
    : 'Grounded answer generation failed';

  return {
    sessionId,
    answer: FAILED_ASSISTANT_ANSWER,
    grounded: false,
    confidence: 'low',
    citations: [],
    partialContext,
    status: 'failed',
    failureReason,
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
      embeddingProvider: deps.embeddingProvider,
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
    status: 'completed',
    failure_reason: null,
    created_by: access.user.id,
  });

  try {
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
      status: 'completed',
      failure_reason: null,
      created_by: access.user.id,
    });

    return {
      sessionId: session.id,
      answer: answer.answer,
      grounded: answer.grounded,
      confidence: answer.confidence,
      citations: answer.citations,
      partialContext: answer.partialContext,
      status: 'completed',
      failureReason: null,
    };
  } catch (error) {
    const failedResponse = buildFailedAssistantResponse(session.id, retrieval.partialContext, error);

    await store.insertMessage('qa_messages', {
      id: generateId(),
      session_id: session.id,
      project_id: access.project.id,
      role: 'assistant',
      content: failedResponse.answer,
      citations: [],
      grounded: false,
      partial_context: failedResponse.partialContext,
      status: 'failed',
      failure_reason: failedResponse.failureReason,
      created_by: access.user.id,
    });

    return failedResponse;
  }
}
