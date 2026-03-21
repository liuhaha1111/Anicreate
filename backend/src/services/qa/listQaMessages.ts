import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {
  AuthError,
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';

export type QaMessageStatus = 'completed' | 'failed';

export interface QaMessageRecord {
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

export interface ListQaMessagesInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  sessionId: string;
}

export interface QaMessagesStore {
  getSession(sessionId: string): Promise<{id: string; projectId: string} | null>;
  listMessages(sessionId: string, projectId: string): Promise<QaMessageRecord[]>;
}

export interface ListQaMessagesDeps extends RequireProjectAccessDeps {
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  store?: QaMessagesStore;
}

function createQaMessagesStore(requestClient: SupabaseClient): QaMessagesStore {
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
        role: (row.role ?? 'assistant') as QaMessageRecord['role'],
        content: String(row.content ?? ''),
        citations: Array.isArray(row.citations) ? (row.citations as Record<string, unknown>[]) : [],
        grounded: typeof row.grounded === 'boolean' ? row.grounded : null,
        partialContext: Boolean(row.partial_context),
        status: row.status === 'failed' ? 'failed' : 'completed',
        failureReason: typeof row.failure_reason === 'string' ? row.failure_reason : null,
        createdAt: String(row.created_at),
      }));
    },
  };
}

export async function listQaMessages(
  input: ListQaMessagesInput,
  deps: ListQaMessagesDeps = {},
): Promise<QaMessageRecord[]> {
  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const store = deps.store ?? createQaMessagesStore(access.requestClient);
  const session = await store.getSession(input.sessionId);
  if (!session || session.projectId !== access.project.id) {
    throw new AuthError(404, 'QA session not found');
  }

  const messages = await store.listMessages(session.id, access.project.id);

  return messages
    .filter((message) => message.projectId === access.project.id && message.sessionId === session.id)
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));
}
