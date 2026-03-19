import {describe, expect, it, vi} from 'vitest';
import {AuthError} from '../../lib/auth/requireUser.js';
import {createDocumentUpload} from './createDocumentUpload.js';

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

describe('createDocumentUpload', () => {
  it.each([
    ['application/pdf', 'script.pdf'],
    ['text/markdown', 'notes.md'],
    ['text/plain', 'story.txt'],
  ])('accepts %s and creates document + ingestion job', async (mimeType, filename) => {
    const inserts: Array<{table: string; payload: Record<string, unknown>}> = [];

    const requestClient = {
      from(table: string) {
        return {
          insert: async (payload: Record<string, unknown>) => {
            inserts.push({table, payload});
            return {error: null};
          },
        };
      },
    };

    const result = await createDocumentUpload(
      {
        request: createRequest(),
        projectId: 'project-a',
        filename,
        mimeType,
      },
      {
        generateId: () => 'doc-fixed-1',
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: requestClient as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
      },
    );

    expect(inserts).toHaveLength(2);
    expect(inserts[0]).toMatchObject({
      table: 'documents',
      payload: {
        id: 'doc-fixed-1',
        project_id: 'project-a',
        mime_type: mimeType,
      },
    });
    expect(inserts[1]).toMatchObject({
      table: 'ingestion_jobs',
      payload: {
        document_id: 'doc-fixed-1',
        project_id: 'project-a',
        status: 'queued',
      },
    });

    expect(result).toEqual({
      documentId: 'doc-fixed-1',
      uploadTarget: {
        bucket: 'qa-documents',
        contentType: mimeType,
        path: `studio-a/project-a/doc-fixed-1/${filename}`,
      },
    });
  });

  it('rolls back the document row when job creation fails', async () => {
    const deletedIds: string[] = [];

    const requestClient = {
      from(table: string) {
        if (table === 'documents') {
          return {
            insert: async () => ({error: null}),
            delete() {
              return {
                eq: async (_column: string, value: string) => {
                  deletedIds.push(value);
                  return {error: null};
                },
              };
            },
          };
        }

        return {
          insert: async () => ({error: {message: 'job insert failed'}}),
        };
      },
    };

    await expect(
      createDocumentUpload(
        {
          request: createRequest(),
          projectId: 'project-a',
          filename: 'story.txt',
          mimeType: 'text/plain',
        },
        {
          generateId: () => 'doc-fixed-1',
          requireProjectAccessFn: async () => ({
            user: {id: 'user-a'} as never,
            accessToken: 'token-member-a',
            requestClient: requestClient as never,
            project: {id: 'project-a', studioId: 'studio-a'},
          }),
        },
      ),
    ).rejects.toEqual(new AuthError(500, 'Failed to create ingestion_jobs: job insert failed'));

    expect(deletedIds).toEqual(['doc-fixed-1']);
  });

  it('rejects unsupported file types', async () => {
    await expect(
      createDocumentUpload(
        {
          request: createRequest(),
          projectId: 'project-a',
          filename: 'poster.png',
          mimeType: 'image/png',
        },
        {
          generateId: () => 'doc-fixed-1',
          requireProjectAccessFn: vi.fn(),
        },
      ),
    ).rejects.toEqual(new AuthError(400, 'Unsupported file type. Allowed: pdf, md, txt'));
  });
});
