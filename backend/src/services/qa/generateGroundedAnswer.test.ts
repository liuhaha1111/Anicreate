import {describe, expect, it, vi} from 'vitest';
import type {RetrievedContextItem} from './retrieveContext.js';
import {generateGroundedAnswer} from './generateGroundedAnswer.js';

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
    {
      sourceType: 'document_chunk',
      sourceId: 'chunk-a',
      title: 'Dock Notes',
      content: 'Dock alarms pulse as the crew approaches the machine bay.',
      score: 0.76,
      citation: {
        sourceType: 'document_chunk',
        sourceId: 'chunk-a',
        title: 'Dock Notes',
        excerpt: 'Dock alarms pulse as the crew approaches the machine bay.',
        documentId: 'doc-1',
        chunkIndex: 0,
      },
    },
  ];
}

describe('generateGroundedAnswer', () => {
  it('normalizes provider output into the qa response contract', async () => {
    const chatProvider = {
      complete: vi.fn().mockResolvedValue({
        content: JSON.stringify({
          answer: 'Aelin finds the dormant machine at the harbor dock while alarms pulse through the bay.',
          grounded: true,
          confidence: 'high',
          citations: ['snapshot-a', 'chunk-a'],
        }),
      }),
    };

    const result = await generateGroundedAnswer(
      {
        question: 'Where does Aelin find the dormant machine?',
        contextItems: createContextItems(),
        partialContext: true,
      },
      {
        chatProvider: chatProvider as never,
        model: 'gpt-5-mini',
      },
    );

    expect(chatProvider.complete).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      answer: 'Aelin finds the dormant machine at the harbor dock while alarms pulse through the bay.',
      grounded: true,
      confidence: 'high',
      citations: [
        createContextItems()[0].citation,
        createContextItems()[1].citation,
      ],
      partialContext: true,
    });
  });

  it('returns an insufficiency response without fake citations when evidence is empty', async () => {
    const chatProvider = {
      complete: vi.fn(),
    };

    const result = await generateGroundedAnswer(
      {
        question: 'What is the machine serial number?',
        contextItems: [],
        partialContext: false,
      },
      {
        chatProvider: chatProvider as never,
        model: 'gpt-5-mini',
      },
    );

    expect(chatProvider.complete).not.toHaveBeenCalled();
    expect(result).toEqual({
      answer: 'The current project materials do not provide enough evidence to answer that confidently yet.',
      grounded: false,
      confidence: 'low',
      citations: [],
      partialContext: false,
    });
  });

  it('throws when the real chat provider returns malformed json', async () => {
    const chatProvider = {
      complete: vi.fn().mockResolvedValue({
        content: 'not-json',
      }),
    };

    await expect(
      generateGroundedAnswer(
        {
          question: 'Where does Aelin find the dormant machine?',
          contextItems: createContextItems(),
          partialContext: false,
        },
        {
          chatProvider: chatProvider as never,
          model: 'gpt-5-mini',
        },
      ),
    ).rejects.toThrow(/malformed/i);
  });
});
