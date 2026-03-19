import type {ChatMessage} from '../../lib/providers/chatProvider.js';
import type {RetrievedContextItem} from './retrieveContext.js';

export interface BuildPromptInput {
  question: string;
  contextItems: RetrievedContextItem[];
}

export function buildPrompt(input: BuildPromptInput): ChatMessage[] {
  const sources = input.contextItems
    .map(
      (item, index) =>
        `Source ${index + 1} [${item.sourceId}] ${item.title}\n${item.content}`,
    )
    .join('\n\n');

  return [
    {
      role: 'system',
      content:
        'Answer only from the provided project evidence. Return JSON with keys: answer, grounded, confidence, citations. citations must be an array of source ids.',
    },
    {
      role: 'user',
      content: `Question: ${input.question}\n\nEvidence:\n${sources}`,
    },
  ];
}
