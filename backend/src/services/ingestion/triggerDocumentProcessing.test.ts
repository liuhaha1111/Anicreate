import {describe, expect, it, vi} from 'vitest';
import {AuthError} from '../../lib/auth/requireUser.js';
import {triggerDocumentProcessing} from './triggerDocumentProcessing.js';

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

describe('triggerDocumentProcessing', () => {
  it('rejects users without project access', async () => {
    const processDocumentJobFn = vi.fn();

    await expect(
      triggerDocumentProcessing(
        {
          request: createRequest(),
          projectId: 'project-a',
          documentId: 'doc-1',
        },
        {
          requireProjectAccessFn: async () => {
            throw new AuthError(403, 'Project access denied');
          },
          processDocumentJobFn,
        },
      ),
    ).rejects.toEqual(new AuthError(403, 'Project access denied'));

    expect(processDocumentJobFn).not.toHaveBeenCalled();
  });

  it('finds a queued job and hands it to processDocumentJob', async () => {
    const processDocumentJobFn = vi.fn().mockResolvedValue(undefined);
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'queued',
      }),
      hasStorageObject: vi.fn().mockResolvedValue(true),
      claimQueuedJob: vi.fn().mockResolvedValue(true),
      readDocumentBytes: vi.fn().mockResolvedValue(new Uint8Array([97])),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn(),
      updateJobStatus: vi.fn(),
    };

    const result = await triggerDocumentProcessing(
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
        processDocumentJobFn,
      },
    );

    expect(result).toEqual({
      documentId: 'doc-1',
      status: 'processing',
    });
    expect(store.claimQueuedJob).toHaveBeenCalledWith('job-1');
    expect(processDocumentJobFn).toHaveBeenCalledTimes(1);
    expect(processDocumentJobFn).toHaveBeenCalledWith(
      'job-1',
      expect.objectContaining({
        store,
      }),
    );
  });

  it('keeps document uploaded and job queued when storage object is missing', async () => {
    const processDocumentJobFn = vi.fn().mockResolvedValue(undefined);
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'queued',
      }),
      hasStorageObject: vi.fn().mockResolvedValue(false),
      claimQueuedJob: vi.fn().mockResolvedValue(true),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    const result = await triggerDocumentProcessing(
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
        processDocumentJobFn,
      },
    );

    expect(result).toEqual({
      documentId: 'doc-1',
      status: 'queued',
    });
    expect(store.updateDocumentStatus).toHaveBeenNthCalledWith(1, 'doc-1', {
      status: 'processing',
      failureReason: null,
    });
    expect(store.updateDocumentStatus).toHaveBeenCalledWith('doc-1', {
      status: 'uploaded',
      failureReason: null,
    });
    expect(store.updateJobStatus).toHaveBeenCalledWith('job-1', {
      status: 'queued',
      errorMessage: null,
    });
    expect(store.claimQueuedJob).toHaveBeenCalledWith('job-1');
    expect(processDocumentJobFn).not.toHaveBeenCalled();
  });

  it('rejects when an ingestion job is already processing', async () => {
    const processDocumentJobFn = vi.fn().mockResolvedValue(undefined);
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'processing',
      }),
      hasStorageObject: vi.fn(),
      claimQueuedJob: vi.fn(),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await expect(
      triggerDocumentProcessing(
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
          processDocumentJobFn,
        },
      ),
    ).rejects.toEqual(new AuthError(409, 'Ingestion job is already processing'));

    expect(processDocumentJobFn).not.toHaveBeenCalled();
  });

  it('rejects when queued job cannot be claimed atomically', async () => {
    const processDocumentJobFn = vi.fn().mockResolvedValue(undefined);
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi
        .fn()
        .mockResolvedValueOnce({
          id: 'job-1',
          documentId: 'doc-1',
          projectId: 'project-a',
          status: 'queued',
        })
        .mockResolvedValueOnce({
          id: 'job-1',
          documentId: 'doc-1',
          projectId: 'project-a',
          status: 'processing',
        }),
      hasStorageObject: vi.fn(),
      claimQueuedJob: vi.fn().mockResolvedValue(false),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await expect(
      triggerDocumentProcessing(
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
          processDocumentJobFn,
        },
      ),
    ).rejects.toEqual(new AuthError(409, 'Ingestion job is already processing'));

    expect(store.hasStorageObject).not.toHaveBeenCalled();
    expect(processDocumentJobFn).not.toHaveBeenCalled();
  });

  it('reports background ingestion failures instead of swallowing them', async () => {
    const ingestionError = new Error('background ingestion failed');
    const processDocumentJobFn = vi.fn().mockRejectedValue(ingestionError);
    const onBackgroundError = vi.fn();
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'queued',
      }),
      hasStorageObject: vi.fn().mockResolvedValue(true),
      claimQueuedJob: vi.fn().mockResolvedValue(true),
      readDocumentBytes: vi.fn().mockResolvedValue(new Uint8Array([97])),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn(),
    };

    const result = await triggerDocumentProcessing(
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
        processDocumentJobFn,
        onBackgroundError,
      },
    );

    expect(result).toEqual({
      documentId: 'doc-1',
      status: 'processing',
    });
    await vi.waitFor(() =>
      expect(onBackgroundError).toHaveBeenCalledWith(
        ingestionError,
        expect.objectContaining({
          jobId: 'job-1',
          documentId: 'doc-1',
          projectId: 'project-a',
        }),
      ),
    );
  });

  it('reverts claimed job and document when storage probe throws before launch', async () => {
    const storageProbeError = new AuthError(500, 'Failed to check storage object: permission denied');
    const processDocumentJobFn = vi.fn().mockResolvedValue(undefined);
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'queued',
      }),
      hasStorageObject: vi.fn().mockRejectedValue(storageProbeError),
      claimQueuedJob: vi.fn().mockResolvedValue(true),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await expect(
      triggerDocumentProcessing(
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
          processDocumentJobFn,
        },
      ),
    ).rejects.toEqual(storageProbeError);

    expect(store.updateDocumentStatus).toHaveBeenNthCalledWith(1, 'doc-1', {
      status: 'processing',
      failureReason: null,
    });
    expect(store.updateDocumentStatus).toHaveBeenNthCalledWith(2, 'doc-1', {
      status: 'uploaded',
      failureReason: null,
    });
    expect(store.updateJobStatus).toHaveBeenCalledWith('job-1', {
      status: 'queued',
      errorMessage: null,
    });
    expect(processDocumentJobFn).not.toHaveBeenCalled();
  });

  it('reverts claimed job and document when process startup throws synchronously', async () => {
    const processDocumentJobFn = vi.fn(() => {
      throw new Error('sync startup failure');
    });
    const store = {
      getDocumentById: vi.fn().mockResolvedValue({
        id: 'doc-1',
        projectId: 'project-a',
        mimeType: 'text/plain',
        storagePath: 'studio-a/project-a/doc-1/notes.txt',
      }),
      getLatestJobForDocument: vi.fn().mockResolvedValue({
        id: 'job-1',
        documentId: 'doc-1',
        projectId: 'project-a',
        status: 'queued',
      }),
      hasStorageObject: vi.fn().mockResolvedValue(true),
      claimQueuedJob: vi.fn().mockResolvedValue(true),
      readDocumentBytes: vi.fn(),
      getJob: vi.fn(),
      getDocument: vi.fn(),
      replaceChunks: vi.fn(),
      updateDocumentStatus: vi.fn().mockResolvedValue(undefined),
      updateJobStatus: vi.fn().mockResolvedValue(undefined),
    };

    await expect(
      triggerDocumentProcessing(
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
          processDocumentJobFn,
        },
      ),
    ).rejects.toEqual(new AuthError(500, 'Failed to start ingestion job'));

    expect(store.updateDocumentStatus).toHaveBeenNthCalledWith(1, 'doc-1', {
      status: 'processing',
      failureReason: null,
    });
    expect(store.updateDocumentStatus).toHaveBeenNthCalledWith(2, 'doc-1', {
      status: 'uploaded',
      failureReason: null,
    });
    expect(store.updateJobStatus).toHaveBeenCalledWith('job-1', {
      status: 'queued',
      errorMessage: null,
    });
  });
});
