import {describe, expect, it} from 'vitest';
import {listQaSessions} from './listQaSessions.js';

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

describe('listQaSessions', () => {
  it('returns only current project sessions ordered by updated time descending', async () => {
    const result = await listQaSessions(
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
          listSessions: async () => [
            {
              id: 'session-older',
              projectId: 'project-a',
              title: 'Older Session',
              createdAt: '2026-03-19T08:00:00.000Z',
              updatedAt: '2026-03-19T08:10:00.000Z',
            },
            {
              id: 'session-other-project',
              projectId: 'project-b',
              title: 'Foreign Session',
              createdAt: '2026-03-19T09:00:00.000Z',
              updatedAt: '2026-03-19T09:10:00.000Z',
            },
            {
              id: 'session-newer',
              projectId: 'project-a',
              title: 'Newer Session',
              createdAt: '2026-03-19T10:00:00.000Z',
              updatedAt: '2026-03-19T10:30:00.000Z',
            },
          ],
        },
      },
    );

    expect(result).toEqual([
      {
        id: 'session-newer',
        projectId: 'project-a',
        title: 'Newer Session',
        createdAt: '2026-03-19T10:00:00.000Z',
        updatedAt: '2026-03-19T10:30:00.000Z',
      },
      {
        id: 'session-older',
        projectId: 'project-a',
        title: 'Older Session',
        createdAt: '2026-03-19T08:00:00.000Z',
        updatedAt: '2026-03-19T08:10:00.000Z',
      },
    ]);
  });
});
