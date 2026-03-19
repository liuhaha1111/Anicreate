import {randomUUID} from 'node:crypto';
import type {Request} from 'express';
import {
  AuthError,
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';

const SUPPORTED_MIME_TYPES = new Set(['application/pdf', 'text/markdown', 'text/plain']);
const SUPPORTED_FILE_TYPES_MESSAGE = 'Unsupported file type. Allowed: pdf, md, txt';

export interface CreateDocumentUploadInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  filename: string;
  mimeType: string;
}

export interface CreateDocumentUploadResult {
  documentId: string;
  uploadTarget: {
    bucket: 'qa-documents';
    path: string;
    contentType: string;
  };
}

export interface CreateDocumentUploadDeps extends RequireProjectAccessDeps {
  generateId?: () => string;
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
}

function assertSupportedFile(input: CreateDocumentUploadInput) {
  if (!input.filename?.trim()) {
    throw new AuthError(400, 'Filename is required');
  }

  if (!input.mimeType?.trim() || !SUPPORTED_MIME_TYPES.has(input.mimeType)) {
    throw new AuthError(400, SUPPORTED_FILE_TYPES_MESSAGE);
  }
}

async function insertRow(
  requestClient: ProjectAccessResult['requestClient'],
  table: 'documents' | 'ingestion_jobs',
  payload: Record<string, unknown>,
) {
  const {error} = await requestClient.from(table).insert(payload);
  if (error) {
    throw new AuthError(500, `Failed to create ${table}: ${error.message}`);
  }
}

async function rollbackDocument(
  requestClient: ProjectAccessResult['requestClient'],
  documentId: string,
) {
  const {error} = await requestClient.from('documents').delete().eq('id', documentId);
  if (error) {
    throw new AuthError(500, `Failed to rollback documents: ${error.message}`);
  }
}

export async function createDocumentUpload(
  input: CreateDocumentUploadInput,
  deps: CreateDocumentUploadDeps = {},
): Promise<CreateDocumentUploadResult> {
  assertSupportedFile(input);

  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const documentId = (deps.generateId ?? randomUUID)();
  const storagePath = `${access.project.studioId}/${access.project.id}/${documentId}/${input.filename}`;

  await insertRow(access.requestClient, 'documents', {
    id: documentId,
    project_id: access.project.id,
    filename: input.filename,
    mime_type: input.mimeType,
    status: 'uploaded',
    storage_path: storagePath,
  });

  try {
    await insertRow(access.requestClient, 'ingestion_jobs', {
      document_id: documentId,
      project_id: access.project.id,
      status: 'queued',
    });
  } catch (error) {
    await rollbackDocument(access.requestClient, documentId);
    throw error;
  }

  return {
    documentId,
    uploadTarget: {
      bucket: 'qa-documents',
      path: storagePath,
      contentType: input.mimeType,
    },
  };
}
