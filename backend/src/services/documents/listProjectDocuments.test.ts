import {describe, expect, it} from 'vitest';
import {listProjectDocuments} from './listProjectDocuments.js';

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

describe('listProjectDocuments', () => {
  it('returns only current project documents with status metadata sorted by update time', async () => {
    const result = await listProjectDocuments(
      {
        request: createRequest(),
        projectId: 'project-a',
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        store: {
          listDocuments: async () => [
            {
              id: 'doc-processing',
              projectId: 'project-a',
              filename: 'harbor-notes.pdf',
              mimeType: 'application/pdf',
              status: 'processing',
              summary: null,
              failureReason: null,
              createdAt: '2026-03-19T08:00:00.000Z',
              updatedAt: '2026-03-19T09:30:00.000Z',
            },
            {
              id: 'doc-other-project',
              projectId: 'project-b',
              filename: 'foreign.txt',
              mimeType: 'text/plain',
              status: 'ready',
              summary: 'Do not leak',
              failureReason: null,
              createdAt: '2026-03-19T07:00:00.000Z',
              updatedAt: '2026-03-19T10:30:00.000Z',
            },
            {
              id: 'doc-ready',
              projectId: 'project-a',
              filename: 'project-context.md',
              mimeType: 'text/markdown',
              status: 'ready',
              summary: 'Core project context',
              failureReason: null,
              createdAt: '2026-03-19T06:00:00.000Z',
              updatedAt: '2026-03-19T11:00:00.000Z',
            },
          ],
        },
      },
    );

    expect(result).toEqual([
      {
        id: 'doc-ready',
        projectId: 'project-a',
        filename: 'project-context.md',
        mimeType: 'text/markdown',
        status: 'ready',
        summary: 'Core project context',
        failureReason: null,
        createdAt: '2026-03-19T06:00:00.000Z',
        updatedAt: '2026-03-19T11:00:00.000Z',
      },
      {
        id: 'doc-processing',
        projectId: 'project-a',
        filename: 'harbor-notes.pdf',
        mimeType: 'application/pdf',
        status: 'processing',
        summary: null,
        failureReason: null,
        createdAt: '2026-03-19T08:00:00.000Z',
        updatedAt: '2026-03-19T09:30:00.000Z',
      },
    ]);
  });
});
