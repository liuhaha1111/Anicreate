import type {ChatProvider} from '../../lib/providers/chatProvider.js';
import {buildPrompt} from './buildPrompt.js';
import type {RetrievedContextItem} from './retrieveContext.js';

export type GroundedConfidence = 'low' | 'medium' | 'high';

export interface GroundedCitation {
  sourceType: 'entity_snapshot' | 'document_chunk';
  sourceId: string;
  title: string;
  excerpt: string;
  entityType?: string;
  entityId?: string;
  documentId?: string;
  chunkIndex?: number;
}

export interface GroundedAnswerResult {
  answer: string;
  grounded: boolean;
  confidence: GroundedConfidence;
  citations: GroundedCitation[];
  partialContext: boolean;
}

export interface GenerateGroundedAnswerInput {
  question: string;
  contextItems: RetrievedContextItem[];
  partialContext: boolean;
}

export interface GenerateGroundedAnswerDeps {
  chatProvider?: ChatProvider;
  model: string;
}

function normalizeConfidence(value: unknown): GroundedConfidence {
  return value === 'high' || value === 'medium' || value === 'low' ? value : 'medium';
}

function resolveCitations(rawCitations: unknown, contextItems: RetrievedContextItem[]) {
  if (!Array.isArray(rawCitations)) {
    return [];
  }

  const known = new Map(contextItems.map((item) => [item.sourceId, item.citation]));
  return rawCitations
    .map((citation) => {
      if (typeof citation === 'string') {
        return known.get(citation) ?? null;
      }

      if (citation && typeof citation === 'object' && 'sourceId' in citation && typeof citation.sourceId === 'string') {
        return known.get(citation.sourceId) ?? null;
      }

      return null;
    })
    .filter((citation): citation is GroundedCitation => citation !== null);
}

function fallbackAnswer(input: GenerateGroundedAnswerInput): GroundedAnswerResult {
  return {
    answer: `Based on the current project materials: ${input.contextItems
      .slice(0, 2)
      .map((item) => item.content)
      .join(' ')}`,
    grounded: true,
    confidence: 'medium',
    citations: input.contextItems.slice(0, 2).map((item) => item.citation),
    partialContext: input.partialContext,
  };
}

export async function generateGroundedAnswer(
  input: GenerateGroundedAnswerInput,
  deps: GenerateGroundedAnswerDeps,
): Promise<GroundedAnswerResult> {
  if (input.contextItems.length === 0) {
    return {
      answer: 'The current project materials do not provide enough evidence to answer that confidently yet.',
      grounded: false,
      confidence: 'low',
      citations: [],
      partialContext: input.partialContext,
    };
  }

  if (!deps.chatProvider) {
    return fallbackAnswer(input);
  }

  const completion = await deps.chatProvider.complete({
    model: deps.model,
    messages: buildPrompt({
      question: input.question,
      contextItems: input.contextItems,
    }),
    temperature: 0.2,
  });

  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = JSON.parse(completion.content) as Record<string, unknown>;
  } catch {
    parsed = null;
  }

  if (!parsed) {
    return fallbackAnswer(input);
  }

  return {
    answer: typeof parsed.answer === 'string' && parsed.answer.trim() ? parsed.answer.trim() : fallbackAnswer(input).answer,
    grounded: parsed.grounded === true,
    confidence: normalizeConfidence(parsed.confidence),
    citations: resolveCitations(parsed.citations, input.contextItems),
    partialContext: input.partialContext,
  };
}
