import type {Request} from 'express';
import {
  AuthError,
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';
import {createDocumentProcessingStore, type TriggerDocumentProcessingStore} from './documentProcessingStore.js';
import {triggerDocumentProcessing, type TriggerDocumentProcessingDeps, type TriggerDocumentProcessingResult} from './triggerDocumentProcessing.js';

export interface RetryDocumentIngestionInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  documentId: string;
}

export interface RetryDocumentIngestionDeps extends TriggerDocumentProcessingDeps {
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  store?: TriggerDocumentProcessingStore;
  triggerDocumentProcessingFn?: (
    input: RetryDocumentIngestionInput,
    deps: TriggerDocumentProcessingDeps,
  ) => Promise<TriggerDocumentProcessingResult>;
}

export async function retryDocumentIngestion(
  input: RetryDocumentIngestionInput,
  deps: RetryDocumentIngestionDeps = {},
): Promise<TriggerDocumentProcessingResult> {
  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const store = deps.store ?? createDocumentProcessingStore(access.requestClient);
  const document = await store.getDocumentById(input.documentId, access.project.id);
  if (!document) {
    throw new AuthError(404, 'Document not found');
  }

  if (document.status !== 'failed') {
    throw new AuthError(409, 'Only failed documents can be retried');
  }

  const latestJob = await store.getLatestJobForDocument(document.id);
  if (!latestJob || latestJob.status !== 'failed') {
    throw new AuthError(409, 'No failed ingestion job available');
  }

  await store.updateDocumentStatus(document.id, {status: 'uploaded', failureReason: null});
  await store.updateJobStatus(latestJob.id, {status: 'queued', errorMessage: null});

  return (deps.triggerDocumentProcessingFn ?? triggerDocumentProcessing)(input, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
    requireProjectAccessFn: deps.requireProjectAccessFn,
    store,
    embeddingProvider: deps.embeddingProvider,
    embeddingModel: deps.embeddingModel,
    processDocumentJobFn: deps.processDocumentJobFn,
    onBackgroundError: deps.onBackgroundError,
  });
}
