import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {
  AuthError,
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';

export interface QaSessionSummary {
  id: string;
  projectId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListQaSessionsInput {
  request: Pick<Request, 'header'>;
  projectId: string;
}

export interface QaSessionsStore {
  listSessions(projectId: string): Promise<QaSessionSummary[]>;
}

export interface ListQaSessionsDeps extends RequireProjectAccessDeps {
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  store?: QaSessionsStore;
}

function createQaSessionsStore(requestClient: SupabaseClient): QaSessionsStore {
  return {
    async listSessions(projectId) {
      const {data, error} = await requestClient
        .from('qa_sessions')
        .select('id,project_id,title,created_at,updated_at')
        .eq('project_id', projectId)
        .order('updated_at', {ascending: false});

      if (error) {
        throw new AuthError(500, `Failed to load qa sessions: ${error.message}`);
      }

      return (data ?? []).map((row) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        title: String(row.title ?? 'Untitled Session'),
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      }));
    },
  };
}

export async function listQaSessions(
  input: ListQaSessionsInput,
  deps: ListQaSessionsDeps = {},
): Promise<QaSessionSummary[]> {
  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const sessions = await (deps.store ?? createQaSessionsStore(access.requestClient)).listSessions(access.project.id);

  return sessions
    .filter((session) => session.projectId === access.project.id)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id));
}
