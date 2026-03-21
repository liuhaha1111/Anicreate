import {describe, expect, it} from 'vitest';
import {AuthError} from '../../lib/auth/requireProjectAccess.js';
import {listQaMessages} from './listQaMessages.js';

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

describe('listQaMessages', () => {
  it('returns one session\'s messages in chronological order', async () => {
    const result = await listQaMessages(
      {
        request: createRequest(),
        projectId: 'project-a',
        sessionId: 'session-1',
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        store: {
          getSession: async () => ({
            id: 'session-1',
            projectId: 'project-a',
          }),
          listMessages: async () => [
            {
              id: 'assistant-message',
              projectId: 'project-a',
              sessionId: 'session-1',
              role: 'assistant',
              content: 'She finds it at the harbor dock.',
              citations: [],
              grounded: true,
              partialContext: false,
              status: 'failed',
              failureReason: 'provider unavailable',
              createdAt: '2026-03-19T10:01:00.000Z',
            },
            {
              id: 'user-message',
              projectId: 'project-a',
              sessionId: 'session-1',
              role: 'user',
              content: 'Where does Aelin find the dormant machine?',
              citations: [],
              grounded: true,
              partialContext: false,
              status: 'completed',
              failureReason: null,
              createdAt: '2026-03-19T10:00:00.000Z',
            },
            {
              id: 'foreign-message',
              projectId: 'project-b',
              sessionId: 'session-9',
              role: 'assistant',
              content: 'Foreign project message',
              citations: [],
              grounded: false,
              partialContext: false,
              status: 'completed',
              failureReason: null,
              createdAt: '2026-03-19T11:00:00.000Z',
            },
          ],
        },
      },
    );

    expect(result.map((message) => message.id)).toEqual(['user-message', 'assistant-message']);
    expect(result).toMatchObject([
      {
        id: 'user-message',
        status: 'completed',
        failureReason: null,
      },
      {
        id: 'assistant-message',
        status: 'failed',
        failureReason: 'provider unavailable',
      },
    ]);
  });

  it('rejects a session that does not belong to the current project', async () => {
    await expect(
      listQaMessages(
        {
          request: createRequest(),
          projectId: 'project-a',
          sessionId: 'session-foreign',
        },
        {
          requireProjectAccessFn: async () => ({
            user: {id: 'user-a'} as never,
            accessToken: 'token-member-a',
            requestClient: {} as never,
            project: {id: 'project-a', studioId: 'studio-a'},
          }),
          store: {
            getSession: async () => ({
              id: 'session-foreign',
              projectId: 'project-b',
            }),
            listMessages: async () => [],
          },
        },
      ),
    ).rejects.toEqual(new AuthError(404, 'QA session not found'));
  });
});
