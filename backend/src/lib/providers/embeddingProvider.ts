export type EmbeddingProviderName = 'openai' | 'google' | 'voyage' | 'mock';

export interface EmbeddingRequest {
  model: string;
  inputs: string[];
}

export interface EmbeddingResponse {
  vectors: number[][];
}

export interface EmbeddingProvider {
  embed(request: EmbeddingRequest): Promise<EmbeddingResponse>;
}
