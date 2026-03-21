import type {Request} from 'express';
import {
  AuthError,
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';
import {createDocumentProcessingStore, type TriggerDocumentProcessingStore} from './documentProcessingStore.js';
import {processDocumentJob, type ProcessDocumentJobDeps} from './processDocumentJob.js';

export interface TriggerDocumentProcessingInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  documentId: string;
}

export interface TriggerDocumentProcessingResult {
  documentId: string;
  status: 'queued' | 'processing' | 'ready' | 'failed';
}

export interface TriggerDocumentProcessingDeps extends RequireProjectAccessDeps {
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  store?: TriggerDocumentProcessingStore;
  embeddingProvider?: ProcessDocumentJobDeps['embeddingProvider'];
  embeddingModel?: ProcessDocumentJobDeps['embeddingModel'];
  processDocumentJobFn?: (jobId: string, deps: ProcessDocumentJobDeps) => Promise<void>;
  onBackgroundError?: (
    error: unknown,
    context: {jobId: string; documentId: string; projectId: string},
  ) => void;
}

function reportBackgroundIngestionError(
  error: unknown,
  context: {jobId: string; documentId: string; projectId: string},
) {
  console.error('Background ingestion failed', {
    jobId: context.jobId,
    documentId: context.documentId,
    projectId: context.projectId,
    error,
  });
}

export async function triggerDocumentProcessing(
  input: TriggerDocumentProcessingInput,
  deps: TriggerDocumentProcessingDeps = {},
): Promise<TriggerDocumentProcessingResult> {
  if (!input.documentId?.trim()) {
    throw new AuthError(400, 'Document id is required');
  }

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

  const job = await store.getLatestJobForDocument(document.id);
  if (!job) {
    throw new AuthError(409, 'No queued ingestion job available');
  }

  if (job.status === 'processing') {
    throw new AuthError(409, 'Ingestion job is already processing');
  }

  if (job.status !== 'queued') {
    throw new AuthError(409, `Ingestion job is not queued: ${job.status}`);
  }

  const jobClaimed = await store.claimQueuedJob(job.id);
  if (!jobClaimed) {
    const latestJob = await store.getLatestJobForDocument(document.id);
    if (latestJob?.status === 'processing') {
      throw new AuthError(409, 'Ingestion job is already processing');
    }

    if (latestJob) {
      throw new AuthError(409, `Ingestion job is not queued: ${latestJob.status}`);
    }

    throw new AuthError(409, 'No queued ingestion job available');
  }

  await store.updateDocumentStatus(document.id, {status: 'processing', failureReason: null});

  const revertPreLaunchClaim = async () => {
    const [documentResult, jobResult] = await Promise.allSettled([
      store.updateDocumentStatus(document.id, {status: 'uploaded', failureReason: null}),
      store.updateJobStatus(job.id, {status: 'queued', errorMessage: null}),
    ]);

    if (documentResult.status === 'rejected') {
      throw documentResult.reason;
    }

    if (jobResult.status === 'rejected') {
      throw jobResult.reason;
    }
  };

  let hasStorageObject = false;
  try {
    hasStorageObject = await store.hasStorageObject(document.storagePath);
  } catch (error) {
    await revertPreLaunchClaim();
    throw error;
  }

  if (!hasStorageObject) {
    await revertPreLaunchClaim();
    return {
      documentId: document.id,
      status: 'queued',
    };
  }

  const processDocumentJobFn = deps.processDocumentJobFn ?? processDocumentJob;
  try {
    void processDocumentJobFn(job.id, {
      store,
      readDocumentBytes: (storagePath) => store.readDocumentBytes(storagePath),
      embeddingProvider: deps.embeddingProvider,
      embeddingModel: deps.embeddingModel,
    }).catch((error) => {
      const onBackgroundError = deps.onBackgroundError ?? reportBackgroundIngestionError;
      onBackgroundError(error, {
        jobId: job.id,
        documentId: document.id,
        projectId: access.project.id,
      });
    });
  } catch {
    await revertPreLaunchClaim();
    throw new AuthError(500, 'Failed to start ingestion job');
  }

  return {
    documentId: document.id,
    status: 'processing',
  };
}
