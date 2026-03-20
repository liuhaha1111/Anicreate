import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatProvider,
} from './chatProvider.js';

export interface OpenAiChatProviderOptions {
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
    return `OpenAI chat request failed with status ${response.status}`;
  }

  try {
    const payload = JSON.parse(text) as {error?: {message?: string}};
    return payload.error?.message ?? text;
  } catch {
    return text;
  }
}

export function createOpenAiChatProvider(options: OpenAiChatProviderOptions): ChatProvider {
  const apiKey = options.apiKey.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is required to create OpenAI chat provider');
  }

  const baseUrl = normalizeBaseUrl(options.baseUrl);

  return {
    async complete(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.model,
          messages: request.messages,
          temperature: request.temperature,
        }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      const payload = (await response.json()) as {
        choices?: Array<{message?: {content?: string | null}}>;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (typeof content !== 'string') {
        throw new Error('OpenAI chat completion did not return text content');
      }

      return {content};
    },
  };
}
