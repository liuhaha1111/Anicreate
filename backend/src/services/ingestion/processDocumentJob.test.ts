import {describe, expect, it, vi} from 'vitest';
import {processDocumentJob} from './processDocumentJob.js';

function toBytes(input: string) {
  return new TextEncoder().encode(input);
}

describe('processDocumentJob', () => {
  it('processes text documents into embedded chunks and marks document ready', async () => {
    const embeddingProvider = {
      embed: vi.fn().mockResolvedValue({
        vectors: [[0.1], [0.2]],
      }),
    };
    const store = {
      getJob: vi.fn().mockResolvedValue({id: 'job-1', documentId: 'doc-1', projectId: 'project-a'}),
      getDocument: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'a.txt',
      }),
      replaceChunks: vi.fn().mockResolvedValue(undefined),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await processDocumentJob('job-1', {
      store,
      readDocumentBytes: async () => toBytes('Alpha section.\n\nBeta section.'),
      embeddingProvider,
      embeddingModel: 'text-embedding-3-small',
    });

    expect(embeddingProvider.embed).toHaveBeenCalledWith({
      model: 'text-embedding-3-small',
      inputs: ['Alpha section.', 'Beta section.'],
    });
    expect(store.replaceChunks).toHaveBeenCalledWith('doc-1', 'project-a', [
      {chunkIndex: 0, content: 'Alpha section.', embedding: [0.1]},
      {chunkIndex: 1, content: 'Beta section.', embedding: [0.2]},
    ]);
    expect(store.updateDocumentStatus).toHaveBeenCalledWith('doc-1', {
      status: 'ready',
      failureReason: null,
    });
    expect(store.updateJobStatus).toHaveBeenCalledWith('job-1', {
      status: 'succeeded',
      errorMessage: null,
    });
  });

  it('uses pdf extraction then the same chunking path', async () => {
    const extractPdfText = vi.fn().mockResolvedValue('PDF line one.\n\nPDF line two.');
    const chunkTextFn = vi.fn().mockReturnValue(['chunk-a', 'chunk-b']);
    const embeddingProvider = {
      embed: vi.fn().mockResolvedValue({
        vectors: [[0.31], [0.32]],
      }),
    };

    const store = {
      getJob: vi.fn().mockResolvedValue({id: 'job-2', documentId: 'doc-2', projectId: 'project-a'}),
      getDocument: vi.fn().mockResolvedValue({
        id: 'doc-2',
        projectId: 'project-a',
        mimeType: 'application/pdf',
        storagePath: 'a.pdf',
      }),
      replaceChunks: vi.fn().mockResolvedValue(undefined),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await processDocumentJob('job-2', {
      store,
      readDocumentBytes: async () => toBytes('ignored bytes'),
      extractPdfText,
      chunkTextFn,
      embeddingProvider,
      embeddingModel: 'text-embedding-3-small',
    });

    expect(extractPdfText).toHaveBeenCalledTimes(1);
    expect(chunkTextFn).toHaveBeenCalledWith('PDF line one.\n\nPDF line two.');
    expect(embeddingProvider.embed).toHaveBeenCalledWith({
      model: 'text-embedding-3-small',
      inputs: ['chunk-a', 'chunk-b'],
    });
    expect(store.replaceChunks).toHaveBeenCalledWith('doc-2', 'project-a', [
      {chunkIndex: 0, content: 'chunk-a', embedding: [0.31]},
      {chunkIndex: 1, content: 'chunk-b', embedding: [0.32]},
    ]);
  });

  it('returns the job to queued when the storage object is not uploaded yet', async () => {
    const store = {
      getJob: vi.fn().mockResolvedValue({id: 'job-3', documentId: 'doc-3', projectId: 'project-a'}),
      getDocument: vi.fn().mockResolvedValue({
        id: 'doc-3',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'a.txt',
      }),
      replaceChunks: vi.fn().mockResolvedValue(undefined),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await expect(
      processDocumentJob('job-3', {
        store,
        readDocumentBytes: async () => {
          throw new Error('storage object not found');
        },
      }),
    ).rejects.toThrowError(/storage object not found/);

    expect(store.updateDocumentStatus).toHaveBeenLastCalledWith('doc-3', {
      status: 'uploaded',
      failureReason: null,
    });
    expect(store.updateJobStatus).toHaveBeenLastCalledWith('job-3', {
      status: 'queued',
      errorMessage: null,
    });
  });

  it('marks document and job as failed when processing throws', async () => {
    const store = {
      getJob: vi.fn().mockResolvedValue({id: 'job-4', documentId: 'doc-4', projectId: 'project-a'}),
      getDocument: vi.fn().mockResolvedValue({
        id: 'doc-4',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'a.txt',
      }),
      replaceChunks: vi.fn().mockResolvedValue(undefined),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await expect(
      processDocumentJob('job-4', {
        store,
        readDocumentBytes: async () => {
          throw new Error('storage read failed');
        },
      }),
    ).rejects.toThrowError(/storage read failed/);

    expect(store.updateDocumentStatus).toHaveBeenCalledWith('doc-4', {
      status: 'failed',
      failureReason: 'storage read failed',
    });
    expect(store.updateJobStatus).toHaveBeenCalledWith('job-4', {
      status: 'failed',
      errorMessage: 'storage read failed',
    });
  });
});
