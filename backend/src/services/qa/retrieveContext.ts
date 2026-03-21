import {getEnv} from '../../config/env.js';
import type {EmbeddingProvider} from '../../lib/providers/embeddingProvider.js';

export interface EntitySnapshotCandidate {
  id: string;
  projectId: string;
  entityType: string;
  entityId: string;
  title: string;
  content: string;
  semanticScore?: number;
}

export interface DocumentChunkCandidate {
  id: string;
  projectId: string;
  documentId: string;
  documentTitle: string;
  chunkIndex: number;
  content: string;
  semanticScore?: number;
}

export interface RetrievedContextItem {
  sourceType: 'entity_snapshot' | 'document_chunk';
  sourceId: string;
  title: string;
  content: string;
  score: number;
  citation: {
    sourceType: 'entity_snapshot' | 'document_chunk';
    sourceId: string;
    title: string;
    excerpt: string;
    entityType?: string;
    entityId?: string;
    documentId?: string;
    chunkIndex?: number;
  };
}

export interface RetrieveContextResult {
  items: RetrievedContextItem[];
  totalChars: number;
  partialContext: boolean;
}

export interface RetrieveContextInput {
  projectId: string;
  question: string;
}

export interface RetrieveContextStore {
  matchEntitySnapshots(projectId: string, embedding: number[], limit: number): Promise<EntitySnapshotCandidate[]>;
  matchDocumentChunks(projectId: string, embedding: number[], limit: number): Promise<DocumentChunkCandidate[]>;
  countProcessingDocuments?(projectId: string): Promise<number>;
}

export interface RetrieveContextDeps {
  store: RetrieveContextStore;
  embeddingProvider?: EmbeddingProvider;
  embeddingModel?: string;
  maxTotalChars?: number;
  snapshotLimit?: number;
  chunkLimit?: number;
}

const DEFAULT_MAX_TOTAL_CHARS = 2000;
const DEFAULT_SNAPSHOT_LIMIT = 8;
const DEFAULT_CHUNK_LIMIT = 12;
const SNAPSHOT_SCORE_BOOST = 0.08;
const KEYWORD_SCORE_WEIGHT = 0.02;

function tokenize(input: string) {
  return input
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function keywordScore(question: string, content: string) {
  const questionTerms = new Set(tokenize(question));
  if (questionTerms.size === 0) {
    return 0;
  }

  const contentTerms = new Set(tokenize(content));
  let matches = 0;
  for (const term of questionTerms) {
    if (contentTerms.has(term)) {
      matches += 1;
    }
  }

  return matches * KEYWORD_SCORE_WEIGHT;
}

function buildSnapshotItem(question: string, candidate: EntitySnapshotCandidate): RetrievedContextItem {
  const score = (candidate.semanticScore ?? 0) + keywordScore(question, candidate.content) + SNAPSHOT_SCORE_BOOST;

  return {
    sourceType: 'entity_snapshot',
    sourceId: candidate.id,
    title: candidate.title,
    content: candidate.content,
    score,
    citation: {
      sourceType: 'entity_snapshot',
      sourceId: candidate.id,
      title: candidate.title,
      excerpt: candidate.content,
      entityType: candidate.entityType,
      entityId: candidate.entityId,
    },
  };
}

function buildChunkItem(question: string, candidate: DocumentChunkCandidate): RetrievedContextItem {
  const score = (candidate.semanticScore ?? 0) + keywordScore(question, candidate.content);

  return {
    sourceType: 'document_chunk',
    sourceId: candidate.id,
    title: candidate.documentTitle,
    content: candidate.content,
    score,
    citation: {
      sourceType: 'document_chunk',
      sourceId: candidate.id,
      title: candidate.documentTitle,
      excerpt: candidate.content,
      documentId: candidate.documentId,
      chunkIndex: candidate.chunkIndex,
    },
  };
}

function dedupeChunks(candidates: DocumentChunkCandidate[]) {
  const selected: DocumentChunkCandidate[] = [];

  for (const candidate of candidates) {
    const duplicate = selected.some(
      (selectedChunk) =>
        selectedChunk.content === candidate.content ||
        (selectedChunk.documentId === candidate.documentId &&
          Math.abs(selectedChunk.chunkIndex - candidate.chunkIndex) <= 1),
    );

    if (!duplicate) {
      selected.push(candidate);
    }
  }

  return selected;
}

async function embedQuestion(question: string, deps: Pick<RetrieveContextDeps, 'embeddingProvider' | 'embeddingModel'>) {
  if (!deps.embeddingProvider) {
    throw new Error('Embedding provider is required to retrieve context');
  }

  const {vectors} = await deps.embeddingProvider.embed({
    model: deps.embeddingModel ?? getEnv().embeddingModel,
    inputs: [question],
  });

  if (vectors.length !== 1) {
    throw new Error('Embedding response size mismatch while retrieving context');
  }

  return vectors[0];
}

export async function retrieveContext(
  input: RetrieveContextInput,
  deps: RetrieveContextDeps,
): Promise<RetrieveContextResult> {
  const maxTotalChars = deps.maxTotalChars ?? DEFAULT_MAX_TOTAL_CHARS;
  const snapshotLimit = deps.snapshotLimit ?? DEFAULT_SNAPSHOT_LIMIT;
  const chunkLimit = deps.chunkLimit ?? DEFAULT_CHUNK_LIMIT;
  const questionEmbedding = await embedQuestion(input.question, deps);

  const [snapshots, chunks, processingCount] = await Promise.all([
    deps.store.matchEntitySnapshots(input.projectId, questionEmbedding, snapshotLimit),
    deps.store.matchDocumentChunks(input.projectId, questionEmbedding, chunkLimit),
    deps.store.countProcessingDocuments?.(input.projectId) ?? Promise.resolve(0),
  ]);

  const dedupedChunks = dedupeChunks(chunks.filter((candidate) => candidate.projectId === input.projectId));

  const ranked = [
    ...snapshots
      .filter((candidate) => candidate.projectId === input.projectId)
      .map((candidate) => buildSnapshotItem(input.question, candidate)),
    ...dedupedChunks.map((candidate) => buildChunkItem(input.question, candidate)),
  ].sort((left, right) => right.score - left.score || left.sourceId.localeCompare(right.sourceId));

  const items: RetrievedContextItem[] = [];
  let totalChars = 0;

  for (const item of ranked) {
    const nextTotal = totalChars + item.content.length;
    if (items.length > 0 && nextTotal > maxTotalChars) {
      continue;
    }

    items.push(item);
    totalChars = nextTotal;
  }

  return {
    items,
    totalChars,
    partialContext: processingCount > 0,
  };
}
