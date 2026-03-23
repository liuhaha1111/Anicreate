import {describe, expect, it, vi} from 'vitest';
import {AuthError} from '../../lib/auth/requireProjectAccess.js';
import type {RetrievedContextItem} from './retrieveContext.js';
import {retryQaMessage} from './retryQaMessage.js';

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

function createContextItems(): RetrievedContextItem[] {
  return [
    {
      sourceType: 'entity_snapshot',
      sourceId: 'snapshot-a',
      title: 'Star Harbor Chronicle',
      content: 'Aelin discovers the dormant machine at the harbor dock.',
      score: 0.82,
      citation: {
        sourceType: 'entity_snapshot',
        sourceId: 'snapshot-a',
        title: 'Star Harbor Chronicle',
        excerpt: 'Aelin discovers the dormant machine at the harbor dock.',
        entityType: 'project',
        entityId: 'project-a',
      },
    },
  ];
}

describe('retryQaMessage', () => {
  it('rejects users without project access', async () => {
    const retrieveContextFn = vi.fn();

    await expect(
      retryQaMessage(
        {
          request: createRequest(),
          projectId: 'project-a',
          sessionId: 'session-1',
          messageId: 'assistant-message-1',
        },
        {
          requireProjectAccessFn: async () => {
            throw new AuthError(403, 'Project access denied');
          },
          retrieveContextFn,
        },
      ),
    ).rejects.toEqual(new AuthError(403, 'Project access denied'));

    expect(retrieveContextFn).not.toHaveBeenCalled();
  });

  it('appends a new assistant attempt for a retryable failed assistant message', async () => {
    const inserts: Array<{table: string; payload: Record<string, unknown>}> = [];
    const store = {
      getSession: vi.fn().mockResolvedValue({
        id: 'session-1',
        projectId: 'project-a',
      }),
      listMessages: vi.fn().mockResolvedValue([
        {
          id: 'user-message-1',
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
          id: 'assistant-message-1',
          projectId: 'project-a',
          sessionId: 'session-1',
          role: 'assistant',
          content: 'The grounded answer could not be generated right now. Please try again.',
          citations: [],
          grounded: false,
          partialContext: false,
          status: 'failed',
          failureReason: 'provider unavailable',
          createdAt: '2026-03-19T10:01:00.000Z',
        },
      ]),
      insertMessage: vi.fn(async (table: string, payload: Record<string, unknown>) => {
        inserts.push({table, payload});
      }),
    };
    const retrieveContextFn = vi.fn().mockResolvedValue({
      items: createContextItems(),
      totalChars: 56,
      partialContext: false,
    });

    const result = await retryQaMessage(
      {
        request: createRequest(),
        projectId: 'project-a',
        sessionId: 'session-1',
        messageId: 'assistant-message-1',
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        retrieveContextFn,
        generateGroundedAnswerFn: async () => ({
          answer: 'She finds it at the harbor dock.',
          grounded: true,
          confidence: 'high',
          citations: [createContextItems()[0].citation],
          partialContext: false,
        }),
        store,
        generateId: () => 'assistant-message-retry-1',
      },
    );

    expect(retrieveContextFn).toHaveBeenCalledWith(
      {
        projectId: 'project-a',
        question: 'Where does Aelin find the dormant machine?',
      },
      expect.any(Object),
    );
    expect(inserts).toEqual([
      {
        table: 'qa_messages',
        payload: {
          id: 'assistant-message-retry-1',
          session_id: 'session-1',
          project_id: 'project-a',
          role: 'assistant',
          content: 'She finds it at the harbor dock.',
          citations: [createContextItems()[0].citation],
          grounded: true,
          partial_context: false,
          status: 'completed',
          failure_reason: null,
          created_by: 'user-a',
        },
      },
    ]);
    expect(result).toEqual({
      sessionId: 'session-1',
      answer: 'She finds it at the harbor dock.',
      grounded: true,
      confidence: 'high',
      citations: [createContextItems()[0].citation],
      partialContext: false,
      status: 'completed',
      failureReason: null,
    });
  });

  it('rejects assistant messages that are not retryable', async () => {
    const retrieveContextFn = vi.fn();
    const store = {
      getSession: vi.fn().mockResolvedValue({
        id: 'session-1',
        projectId: 'project-a',
      }),
      listMessages: vi.fn().mockResolvedValue([
        {
          id: 'user-message-1',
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
          id: 'assistant-message-1',
          projectId: 'project-a',
          sessionId: 'session-1',
          role: 'assistant',
          content: 'She finds it at the harbor dock.',
          citations: [],
          grounded: true,
          partialContext: false,
          status: 'completed',
          failureReason: null,
          createdAt: '2026-03-19T10:01:00.000Z',
        },
      ]),
      insertMessage: vi.fn(),
    };

    await expect(
      retryQaMessage(
        {
          request: createRequest(),
          projectId: 'project-a',
          sessionId: 'session-1',
          messageId: 'assistant-message-1',
        },
        {
          requireProjectAccessFn: async () => ({
            user: {id: 'user-a'} as never,
            accessToken: 'token-member-a',
            requestClient: {} as never,
            project: {id: 'project-a', studioId: 'studio-a'},
          }),
          retrieveContextFn,
          store,
        },
      ),
    ).rejects.toEqual(new AuthError(409, 'QA message is not retryable'));

    expect(retrieveContextFn).not.toHaveBeenCalled();
    expect(store.insertMessage).not.toHaveBeenCalled();
  });
});
