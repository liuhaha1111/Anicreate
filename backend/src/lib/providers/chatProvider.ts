export type ChatProviderName = 'openai' | 'google' | 'anthropic' | 'mock';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
}

export interface ChatCompletionResponse {
  content: string;
}

export interface ChatProvider {
  complete(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;
}
