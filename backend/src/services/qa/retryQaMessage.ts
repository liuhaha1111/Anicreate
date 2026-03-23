import {randomUUID} from 'node:crypto';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
  AuthError,
} from '../../lib/auth/requireProjectAccess.js';
import {getEnv} from '../../config/env.js';
import type {EmbeddingProvider} from '../../lib/providers/embeddingProvider.js';
import {generateGroundedAnswer, type GenerateGroundedAnswerDeps, type GroundedAnswerResult} from './generateGroundedAnswer.js';
import {
  retrieveContext,
  type RetrieveContextDeps,
  type RetrieveContextResult,
} from './retrieveContext.js';
import type {CreateQaResponseResult, QaMessageStatus} from './createQaResponse.js';

const FAILED_ASSISTANT_ANSWER = 'The grounded answer could not be generated right now. Please try again.';

interface RetryQaMessageRecord {
  id: string;
  projectId: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations: Record<string, unknown>[];
  grounded: boolean | null;
  partialContext: boolean;
  status: QaMessageStatus;
  failureReason: string | null;
  createdAt: string;
}

export interface RetryQaMessageInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  sessionId: string;
  messageId: string;
}

export interface RetryQaStore {
  getSession(sessionId: string): Promise<{id: string; projectId: string} | null>;
  listMessages(sessionId: string, projectId: string): Promise<RetryQaMessageRecord[]>;
  insertMessage(table: 'qa_messages', payload: Record<string, unknown>): Promise<void>;
}

export interface RetryQaMessageDeps extends RequireProjectAccessDeps, Partial<GenerateGroundedAnswerDeps> {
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
  store?: RetryQaStore;
  generateId?: () => string;
}

function createRetryQaStore(requestClient: SupabaseClient): RetryQaStore {
  return {
    async getSession(sessionId) {
      const {data, error} = await requestClient
        .from('qa_sessions')
        .select('id,project_id')
        .eq('id', sessionId)
        .maybeSingle<{id: string; project_id: string}>();

      if (error) {
        throw new AuthError(500, `Failed to load qa session: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        id: String(data.id),
        projectId: String(data.project_id),
      };
    },

    async listMessages(sessionId, projectId) {
      const {data, error} = await requestClient
        .from('qa_messages')
        .select('id,project_id,session_id,role,content,citations,grounded,partial_context,status,failure_reason,created_at')
        .eq('project_id', projectId)
        .eq('session_id', sessionId)
        .order('created_at', {ascending: true});

      if (error) {
        throw new AuthError(500, `Failed to load qa messages: ${error.message}`);
      }

      return (data ?? []).map((row) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        sessionId: String(row.session_id),
        role: (row.role ?? 'assistant') as RetryQaMessageRecord['role'],
        content: String(row.content ?? ''),
        citations: Array.isArray(row.citations) ? (row.citations as Record<string, unknown>[]) : [],
        grounded: typeof row.grounded === 'boolean' ? row.grounded : null,
        partialContext: Boolean(row.partial_context),
        status: row.status === 'failed' ? 'failed' : 'completed',
        failureReason: typeof row.failure_reason === 'string' ? row.failure_reason : null,
        createdAt: String(row.created_at),
      }));
    },

    async insertMessage(table, payload) {
      const {error} = await requestClient.from(table).insert(payload);
      if (error) {
        throw new Error(`Failed to insert ${table}: ${error.message}`);
      }
    },
  };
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

export async function retryQaMessage(
  input: RetryQaMessageInput,
  deps: RetryQaMessageDeps = {},
): Promise<CreateQaResponseResult> {
  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const store = deps.store ?? createRetryQaStore(access.requestClient);
  const session = await store.getSession(input.sessionId);
  if (!session || session.projectId !== access.project.id) {
    throw new AuthError(404, 'QA session not found');
  }

  const orderedMessages = (await store.listMessages(session.id, access.project.id))
    .filter((message) => message.projectId === access.project.id && message.sessionId === session.id)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));

  const targetIndex = orderedMessages.findIndex((message) => message.id === input.messageId);
  if (targetIndex < 0) {
    throw new AuthError(404, 'QA message not found');
  }

  const targetMessage = orderedMessages[targetIndex];
  if (targetMessage.role !== 'assistant' || targetMessage.status !== 'failed') {
    throw new AuthError(409, 'QA message is not retryable');
  }

  const sourceQuestion = [...orderedMessages.slice(0, targetIndex)].reverse().find((message) => message.role === 'user');
  if (!sourceQuestion) {
    throw new AuthError(409, 'Retry source question not found');
  }

  const retrieval = await (deps.retrieveContextFn ?? retrieveContext)(
    {
      projectId: access.project.id,
      question: sourceQuestion.content,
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

  try {
    const answer = await generateGroundedAnswerFn(
      {
        question: sourceQuestion.content,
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

