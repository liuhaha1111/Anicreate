import {getEnv, type BackendEnv} from '../config/env.js';
import type {ChatProvider} from '../lib/providers/chatProvider.js';
import type {EmbeddingProvider} from '../lib/providers/embeddingProvider.js';
import {createOpenAiChatProvider} from '../lib/providers/openaiChatProvider.js';
import {createOpenAiEmbeddingProvider} from '../lib/providers/openaiEmbeddingProvider.js';

export interface AppRuntime {
  chatProvider?: ChatProvider;
  embeddingProvider?: EmbeddingProvider;
}

function createMockChatProvider(): ChatProvider {
  return {
    async complete() {
      return {
        content: JSON.stringify({
          answer: 'Mock response',
          grounded: false,
          confidence: 'low',
          citations: [],
        }),
      };
    },
  };
}

function createMockEmbeddingProvider(): EmbeddingProvider {
  return {
    async embed(request) {
      return {
        vectors: request.inputs.map(() => [0]),
      };
    },
  };
}

function requireOpenAiApiKey(env: BackendEnv) {
  if (!env.openAiApiKey) {
    throw new Error('OPENAI_API_KEY is required when using openai providers');
  }

  return env.openAiApiKey;
}

function buildChatProvider(env: BackendEnv): ChatProvider {
  if (env.chatProvider === 'mock') {
    return createMockChatProvider();
  }

  if (env.chatProvider === 'openai') {
    return createOpenAiChatProvider({
      apiKey: requireOpenAiApiKey(env),
    });
  }

  throw new Error(`Unsupported chat provider in runtime: ${env.chatProvider}`);
}

function buildEmbeddingProvider(env: BackendEnv): EmbeddingProvider {
  if (env.embeddingProvider === 'mock') {
    return createMockEmbeddingProvider();
  }

  if (env.embeddingProvider === 'openai') {
    return createOpenAiEmbeddingProvider({
      apiKey: requireOpenAiApiKey(env),
    });
  }

  throw new Error(`Unsupported embedding provider in runtime: ${env.embeddingProvider}`);
}

export function buildAppRuntime(env: BackendEnv = getEnv()): AppRuntime {
  return {
    chatProvider: buildChatProvider(env),
    embeddingProvider: buildEmbeddingProvider(env),
  };
}
