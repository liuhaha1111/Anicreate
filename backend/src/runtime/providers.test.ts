import {describe, expect, it} from 'vitest';
import type {BackendEnv} from '../config/env.js';
import {buildAppRuntime} from './providers.js';

function createEnv(overrides: Partial<BackendEnv> = {}): BackendEnv {
  return {
    nodeEnv: 'test',
    port: 4001,
    supabaseUrl: 'https://example.supabase.co',
    supabaseAnonKey: 'anon-key',
    supabaseServiceRoleKey: 'service-role-key',
    chatProvider: 'mock',
    chatModel: 'gpt-5-mini',
    embeddingProvider: 'mock',
    embeddingModel: 'text-embedding-3-small',
    openAiApiKey: null,
    ...overrides,
  };
}

describe('buildAppRuntime', () => {
  it('throws when chat provider is openai but OPENAI_API_KEY is missing', () => {
    const env = createEnv({chatProvider: 'openai', openAiApiKey: null});

    expect(() => buildAppRuntime(env)).toThrowError(/OPENAI_API_KEY/);
  });

  it('throws when embedding provider is openai but OPENAI_API_KEY is missing', () => {
    const env = createEnv({embeddingProvider: 'openai', openAiApiKey: null});

    expect(() => buildAppRuntime(env)).toThrowError(/OPENAI_API_KEY/);
  });

  it('builds openai chat and embedding providers when openai config is valid', () => {
    const runtime = buildAppRuntime(
      createEnv({
        chatProvider: 'openai',
        embeddingProvider: 'openai',
        openAiApiKey: 'openai-key',
      }),
    );

    expect(runtime.chatProvider).toBeDefined();
    expect(runtime.embeddingProvider).toBeDefined();
  });

  it('builds mock providers without OPENAI_API_KEY', () => {
    const runtime = buildAppRuntime(createEnv());

    expect(runtime.chatProvider).toBeDefined();
    expect(runtime.embeddingProvider).toBeDefined();
  });
});
