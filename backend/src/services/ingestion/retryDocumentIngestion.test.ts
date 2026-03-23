import {describe, expect, it, vi} from 'vitest';
import {AuthError} from '../../lib/auth/requireUser.js';
import {retryDocumentIngestion} from './retryDocumentIngestion.js';

function createRequest() {
  return {
    header(name: string) {
      if (name.toLowerCase() === 'authorization') {
        return 'Bearer token-member-a';
      }

      return undefined;
    },
  };
}

describe('retryDocumentIngestion', () => {
  it('rejects users without project access', async () => {
    const triggerDocumentProcessingFn = vi.fn();

    await expect(
      retryDocumentIngestion(
        {
          request: createRequest(),
          projectId: 'project-a',
          documentId: 'doc-1',
        },
        {
          requireProjectAccessFn: async () => {
            throw new AuthError(403, 'Project access denied');
          },
          triggerDocumentProcessingFn,
        },
      ),
    ).rejects.toEqual(new AuthError(403, 'Project access denied'));

    expect(triggerDocumentProcessingFn).not.toHaveBeenCalled();
  });

  it('re-queues a failed document and hands it back to triggerDocumentProcessing', async () => {
    const input = {
      request: createRequest(),
      projectId: 'project-a',
      documentId: 'doc-1',
    };
    const triggerDocumentProcessingFn = vi.fn().mockResolvedValue({
      documentId: 'doc-1',
      status: 'processing',
    });
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
        status: 'failed',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'failed',
      }),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
      hasStorageObject: vi.fn(),
      claimQueuedJob: vi.fn(),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
    };

    const result = await retryDocumentIngestion(input, {
      requireProjectAccessFn: async () => ({
        user: {id: 'user-a'} as never,
        accessToken: 'token-member-a',
        requestClient: {} as never,
        project: {id: 'project-a', studioId: 'studio-a'},
      }),
      store,
      triggerDocumentProcessingFn,
    });

    expect(result).toEqual({
      documentId: 'doc-1',
      status: 'processing',
    });
    expect(store.updateDocumentStatus).toHaveBeenCalledWith('doc-1', {
      status: 'uploaded',
      failureReason: null,
    });
    expect(store.updateJobStatus).toHaveBeenCalledWith('job-1', {
      status: 'queued',
      errorMessage: null,
    });
    expect(triggerDocumentProcessingFn).toHaveBeenCalledWith(
      input,
      expect.objectContaining({
        store,
      }),
    );
  });

  it('rejects documents that are not failed', async () => {
    const triggerDocumentProcessingFn = vi.fn();
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
        status: 'ready',
      }),
      getLatestJobForDocument: vi.fn(),
      updateDocumentStatus: vi.fn(),
      updateJobStatus: vi.fn(),
      hasStorageObject: vi.fn(),
      claimQueuedJob: vi.fn(),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
    };

    await expect(
      retryDocumentIngestion(
        {
          request: createRequest(),
          projectId: 'project-a',
          documentId: 'doc-1',
        },
        {
          requireProjectAccessFn: async () => ({
            user: {id: 'user-a'} as never,
            accessToken: 'token-member-a',
            requestClient: {} as never,
            project: {id: 'project-a', studioId: 'studio-a'},
          }),
          store,
          triggerDocumentProcessingFn,
        },
      ),
    ).rejects.toEqual(new AuthError(409, 'Only failed documents can be retried'));

    expect(store.getLatestJobForDocument).not.toHaveBeenCalled();
    expect(triggerDocumentProcessingFn).not.toHaveBeenCalled();
  });
});
