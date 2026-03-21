import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
  AuthError,
} from '../../lib/auth/requireProjectAccess.js';

export interface ProjectDocumentSummary {
  id: string;
  projectId: string;
  filename: string;
  mimeType: string;
  status: 'uploaded' | 'processing' | 'ready' | 'failed';
  summary: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListProjectDocumentsInput {
  request: Pick<Request, 'header'>;
  projectId: string;
}

export interface ProjectDocumentsStore {
  listDocuments(projectId: string): Promise<ProjectDocumentSummary[]>;
}

export interface ListProjectDocumentsDeps extends RequireProjectAccessDeps {
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  store?: ProjectDocumentsStore;
}

function createProjectDocumentsStore(requestClient: SupabaseClient): ProjectDocumentsStore {
  return {
    async listDocuments(projectId) {
      const {data, error} = await requestClient
        .from('documents')
        .select('id,project_id,filename,mime_type,status,summary,failure_reason,created_at,updated_at')
        .eq('project_id', projectId)
        .order('updated_at', {ascending: false});

      if (error) {
        throw new AuthError(500, `Failed to load documents: ${error.message}`);
      }

      return (data ?? []).map((row) => ({
        id: String(row.id),
        projectId: String(row.project_id),
        filename: String(row.filename ?? ''),
        mimeType: String(row.mime_type ?? ''),
        status: (row.status ?? 'uploaded') as ProjectDocumentSummary['status'],
        summary: row.summary ? String(row.summary) : null,
        failureReason: row.failure_reason ? String(row.failure_reason) : null,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      }));
    },
  };
}

export async function listProjectDocuments(
  input: ListProjectDocumentsInput,
  deps: ListProjectDocumentsDeps = {},
): Promise<ProjectDocumentSummary[]> {
  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const documents = await (deps.store ?? createProjectDocumentsStore(access.requestClient)).listDocuments(access.project.id);

  return documents
    .filter((document) => document.projectId === access.project.id)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id));
}
