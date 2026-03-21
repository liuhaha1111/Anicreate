import {describe, expect, it, vi} from 'vitest';
import type {RetrievedContextItem} from './retrieveContext.js';
import {createQaResponse} from './createQaResponse.js';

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

describe('createQaResponse', () => {
  it('passes the runtime embedding provider into retrieval', async () => {
    const embeddingProvider = {
      embed: vi.fn(),
    };
    const retrieveContextFn = vi.fn().mockResolvedValue({
      items: createContextItems(),
      totalChars: 56,
      partialContext: false,
    });
    const store = {
      createSession: vi.fn().mockResolvedValue({id: 'session-0', title: 'Where does Aelin find the dormant machine?'}),
      insertMessage: vi.fn().mockResolvedValue(undefined),
    };

    await createQaResponse(
      {
        request: createRequest(),
        projectId: 'project-a',
        question: 'Where does Aelin find the dormant machine?',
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
        embeddingProvider,
        store,
        generateId: (() => {
          const ids = ['user-message-0', 'assistant-message-0'];
          return () => ids.shift() ?? 'extra-id';
        })(),
      },
    );

    expect(retrieveContextFn).toHaveBeenCalledWith(
      {
        projectId: 'project-a',
        question: 'Where does Aelin find the dormant machine?',
      },
      expect.objectContaining({
        embeddingProvider,
      }),
    );
  });

  it('persists user and assistant messages with citation payloads', async () => {
    const inserts: Array<{table: string; payload: Record<string, unknown>}> = [];
    const store = {
      createSession: vi.fn().mockResolvedValue({id: 'session-1', title: 'Where does Aelin find the dormant machine?'}),
      insertMessage: vi.fn(async (table: string, payload: Record<string, unknown>) => {
        inserts.push({table, payload});
      }),
    };

    const result = await createQaResponse(
      {
        request: createRequest(),
        projectId: 'project-a',
        question: 'Where does Aelin find the dormant machine?',
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        retrieveContextFn: async () => ({
          items: createContextItems(),
          totalChars: 56,
          partialContext: false,
        }),
        generateGroundedAnswerFn: async () => ({
          answer: 'She finds it at the harbor dock.',
          grounded: true,
          confidence: 'high',
          citations: [createContextItems()[0].citation],
          partialContext: false,
        }),
        store,
        generateId: (() => {
          const ids = ['user-message-1', 'assistant-message-1'];
          return () => ids.shift() ?? 'extra-id';
        })(),
      },
    );

    expect(store.createSession).toHaveBeenCalledWith({
      projectId: 'project-a',
      userId: 'user-a',
      title: 'Where does Aelin find the dormant machine?',
    });
    expect(inserts).toEqual([
      {
        table: 'qa_messages',
        payload: {
          id: 'user-message-1',
          session_id: 'session-1',
          project_id: 'project-a',
          role: 'user',
          content: 'Where does Aelin find the dormant machine?',
          citations: [],
          grounded: true,
          partial_context: false,
          status: 'completed',
          failure_reason: null,
          created_by: 'user-a',
        },
      },
      {
        table: 'qa_messages',
        payload: {
          id: 'assistant-message-1',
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

  it('stores a failed assistant message and returns an explicit failed response when assistant generation fails', async () => {
    const inserts: Array<{table: string; payload: Record<string, unknown>}> = [];
    const store = {
      createSession: vi.fn().mockResolvedValue({id: 'session-1', title: 'Where does Aelin find the dormant machine?'}),
      insertMessage: vi.fn(async (table: string, payload: Record<string, unknown>) => {
        inserts.push({table, payload});
      }),
    };

    const result = await createQaResponse(
      {
        request: createRequest(),
        projectId: 'project-a',
        question: 'Where does Aelin find the dormant machine?',
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        retrieveContextFn: async () => ({
          items: createContextItems(),
          totalChars: 56,
          partialContext: false,
        }),
        generateGroundedAnswerFn: async () => {
          throw new Error('provider unavailable');
        },
        store,
        generateId: (() => {
          const ids = ['user-message-2', 'assistant-message-2'];
          return () => ids.shift() ?? 'extra-id';
        })(),
      },
    );

    expect(inserts).toEqual([
      {
        table: 'qa_messages',
        payload: {
          id: 'user-message-2',
          session_id: 'session-1',
          project_id: 'project-a',
          role: 'user',
          content: 'Where does Aelin find the dormant machine?',
          citations: [],
          grounded: true,
          partial_context: false,
          status: 'completed',
          failure_reason: null,
          created_by: 'user-a',
        },
      },
      {
        table: 'qa_messages',
        payload: {
          id: 'assistant-message-2',
          session_id: 'session-1',
          project_id: 'project-a',
          role: 'assistant',
          content: 'The grounded answer could not be generated right now. Please try again.',
          citations: [],
          grounded: false,
          partial_context: false,
          status: 'failed',
          failure_reason: 'provider unavailable',
          created_by: 'user-a',
        },
      },
    ]);
    expect(result).toEqual({
      sessionId: 'session-1',
      answer: 'The grounded answer could not be generated right now. Please try again.',
      grounded: false,
      confidence: 'low',
      citations: [],
      partialContext: false,
      status: 'failed',
      failureReason: 'provider unavailable',
    });
  });
});
