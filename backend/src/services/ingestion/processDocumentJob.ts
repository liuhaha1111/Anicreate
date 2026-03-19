import {chunkText} from './chunkText.js';
import {extractPdfText, extractUtf8Text} from './extractText.js';

export interface StoredIngestionJob {
  id: string;
  documentId: string;
  projectId: string;
}

export interface StoredDocument {
  id: string;
  projectId: string;
  mimeType: string;
  storagePath: string;
}

export interface DocumentProcessingStore {
  getJob(jobId: string): Promise<StoredIngestionJob | null>;
  getDocument(documentId: string): Promise<StoredDocument | null>;
  replaceChunks(documentId: string, projectId: string, chunks: string[]): Promise<void>;
  updateDocumentStatus(
    documentId: string,
    payload: {status: 'uploaded' | 'processing' | 'ready' | 'failed'; failureReason: string | null},
  ): Promise<void>;
  updateJobStatus(
    jobId: string,
    payload: {status: 'queued' | 'processing' | 'succeeded' | 'failed'; errorMessage: string | null},
  ): Promise<void>;
}

export interface ProcessDocumentJobDeps {
  store: DocumentProcessingStore;
  readDocumentBytes: (storagePath: string) => Promise<Uint8Array>;
  extractPdfText?: (bytes: Uint8Array) => Promise<string>;
  chunkTextFn?: (input: string) => string[];
}

function toFailureMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  return 'Document processing failed';
}

function isStoragePendingError(error: unknown) {
  const message = toFailureMessage(error).toLowerCase();
  return /not found|not uploaded|enoent|missing|no such key/.test(message);
}

export async function processDocumentJob(jobId: string, deps: ProcessDocumentJobDeps) {
  const job = await deps.store.getJob(jobId);
  if (!job) {
    throw new Error(`Ingestion job not found: ${jobId}`);
  }

  const document = await deps.store.getDocument(job.documentId);
  if (!document) {
    throw new Error(`Document not found for ingestion job: ${job.documentId}`);
  }

  await deps.store.updateJobStatus(job.id, {status: 'processing', errorMessage: null});
  await deps.store.updateDocumentStatus(document.id, {status: 'processing', failureReason: null});

  try {
    const bytes = await deps.readDocumentBytes(document.storagePath);
    const extractedText =
      document.mimeType === 'application/pdf'
        ? await (deps.extractPdfText ?? extractPdfText)(bytes)
        : extractUtf8Text(bytes);
    const chunks = (deps.chunkTextFn ?? chunkText)(extractedText).filter((chunk) => chunk.trim().length > 0);

    await deps.store.replaceChunks(document.id, job.projectId, chunks);
    await deps.store.updateDocumentStatus(document.id, {status: 'ready', failureReason: null});
    await deps.store.updateJobStatus(job.id, {status: 'succeeded', errorMessage: null});
  } catch (error) {
    if (isStoragePendingError(error)) {
      await deps.store.updateDocumentStatus(document.id, {status: 'uploaded', failureReason: null});
      await deps.store.updateJobStatus(job.id, {status: 'queued', errorMessage: null});
      throw error instanceof Error ? error : new Error(toFailureMessage(error));
    }

    const failureMessage = toFailureMessage(error);
    await deps.store.updateDocumentStatus(document.id, {status: 'failed', failureReason: failureMessage});
    await deps.store.updateJobStatus(job.id, {status: 'failed', errorMessage: failureMessage});

    throw error instanceof Error ? error : new Error(failureMessage);
  }
}
