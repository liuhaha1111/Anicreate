import type {
  EmbeddingProvider,
  EmbeddingRequest,
  EmbeddingResponse,
} from './embeddingProvider.js';

export interface OpenAiEmbeddingProviderOptions {
  apiKey: string;
  baseUrl?: string;
}

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';

function normalizeBaseUrl(baseUrl?: string) {
  return (baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/$/, '');
}

async function readErrorMessage(response: Response) {
  const text = await response.text();
  if (!text.trim()) {
    return `OpenAI embedding request failed with status ${response.status}`;
  }

  try {
    const payload = JSON.parse(text) as {error?: {message?: string}};
    return payload.error?.message ?? text;
  } catch {
    return text;
  }
}

export function createOpenAiEmbeddingProvider(options: OpenAiEmbeddingProviderOptions): EmbeddingProvider {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is required to create OpenAI embedding provider');
  }

  const baseUrl = normalizeBaseUrl(options.baseUrl);

  return {
    async embed(request: EmbeddingRequest): Promise<EmbeddingResponse> {
      const response = await fetch(`${baseUrl}/embeddings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.model,
          input: request.inputs,
        }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      const payload = (await response.json()) as {
        data?: Array<{embedding?: number[]}>;
      };
      const vectors = (payload.data ?? []).map((item) => item.embedding ?? []);
      if (vectors.length !== request.inputs.length) {
        throw new Error('OpenAI embedding response size mismatch');
      }

      return {vectors};
    },
  };
}
