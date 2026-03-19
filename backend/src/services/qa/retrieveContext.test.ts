import {describe, expect, it} from 'vitest';
import {retrieveContext} from './retrieveContext.js';

describe('retrieveContext', () => {
  it('filters by project, ranks snapshots ahead on close scores, de-duplicates chunks, and caps context size', async () => {
    const result = await retrieveContext(
      {
        projectId: 'project-a',
        question: 'What happens at the harbor dock?',
      },
      {
        maxTotalChars: 120,
        store: {
          listEntitySnapshots: async () => [
            {
              id: 'snapshot-a',
              projectId: 'project-a',
              entityType: 'project',
              entityId: 'project-a',
              title: 'Star Harbor Chronicle',
              content: 'The harbor dock is where the dormant machine returns.',
              semanticScore: 0.7,
            },
            {
              id: 'snapshot-b',
              projectId: 'project-b',
              entityType: 'project',
              entityId: 'project-b',
              title: 'Cloud City',
              content: 'This is another project and must never appear.',
              semanticScore: 0.99,
            },
          ],
          listDocumentChunks: async () => [
            {
              id: 'chunk-a',
              projectId: 'project-a',
              documentId: 'doc-1',
              documentTitle: 'Dock Notes',
              chunkIndex: 0,
              content: 'Dock alarms pulse across the harbor as the crew arrives.',
              semanticScore: 0.71,
            },
            {
              id: 'chunk-a-dup',
              projectId: 'project-a',
              documentId: 'doc-9',
              documentTitle: 'Duplicate Notes',
              chunkIndex: 0,
              content: 'Dock alarms pulse across the harbor as the crew arrives.',
              semanticScore: 0.9,
            },
            {
              id: 'chunk-b',
              projectId: 'project-a',
              documentId: 'doc-1',
              documentTitle: 'Dock Notes',
              chunkIndex: 1,
              content: 'The machine bay door cracks open while cables spark.',
              semanticScore: 0.69,
            },
            {
              id: 'chunk-c',
              projectId: 'project-a',
              documentId: 'doc-2',
              documentTitle: 'Long Report',
              chunkIndex: 0,
              content: 'This long report describes every supply manifest and maintenance log in excessive detail.',
              semanticScore: 0.4,
            },
            {
              id: 'chunk-d',
              projectId: 'project-b',
              documentId: 'doc-3',
              documentTitle: 'Wrong Project',
              chunkIndex: 0,
              content: 'Another project should be filtered out entirely.',
              semanticScore: 0.95,
            },
          ],
          countProcessingDocuments: async () => 1,
        },
      },
    );

    expect(result.partialContext).toBe(true);
    expect(result.items).toEqual([
      expect.objectContaining({
        sourceType: 'entity_snapshot',
        sourceId: 'snapshot-a',
        title: 'Star Harbor Chronicle',
      }),
      expect.objectContaining({
        sourceType: 'document_chunk',
        sourceId: 'chunk-a',
        title: 'Dock Notes',
      }),
    ]);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].score).toBeGreaterThan(result.items[1].score);
    expect(result.items.some((item) => item.sourceId === 'snapshot-b')).toBe(false);
    expect(result.items.some((item) => item.sourceId === 'chunk-a-dup')).toBe(false);
    expect(result.items.some((item) => item.sourceId === 'chunk-b')).toBe(false);
    expect(result.totalChars).toBeLessThanOrEqual(120);
  });
});
