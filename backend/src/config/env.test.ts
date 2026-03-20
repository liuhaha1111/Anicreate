import {describe, expect, it} from 'vitest';
import {parseBackendEnv} from './env.js';

function createValidInput() {
  return {
    NODE_ENV: 'test',
    PORT: '4100',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_ANON_KEY: 'anon-key',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    CHAT_PROVIDER: 'openai',
    CHAT_MODEL: 'gpt-5-mini',
    EMBEDDING_PROVIDER: 'openai',
    EMBEDDING_MODEL: 'text-embedding-3-small',
    OPENAI_API_KEY: 'openai-key',
  };
}

describe('parseBackendEnv', () => {
  it('parses a valid env object and applies defaults', () => {
    const input: Record<string, string> = createValidInput();
    delete input.NODE_ENV;
    delete input.PORT;

    const parsed = parseBackendEnv(input);

    expect(parsed).toMatchObject({
      nodeEnv: 'development',
      port: 4001,
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon-key',
      chatProvider: 'openai',
      embeddingProvider: 'openai',
      openAiApiKey: 'openai-key',
    });
  });

  it('validates required variables', () => {
    const input: Record<string, string> = createValidInput();
    delete input.SUPABASE_URL;

    expect(() => parseBackendEnv(input)).toThrowError(/Missing required environment variable: SUPABASE_URL/);
  });

  it('requires supabase anon key for request-scoped clients', () => {
    const input: Record<string, string> = createValidInput();
    delete input.SUPABASE_ANON_KEY;

    expect(() => parseBackendEnv(input)).toThrowError(/Missing required environment variable: SUPABASE_ANON_KEY/);
  });

  it('rejects unsupported chat provider values', () => {
    const input: Record<string, string> = createValidInput();
    input.CHAT_PROVIDER = 'unsupported-provider';

    expect(() => parseBackendEnv(input)).toThrowError(/Invalid CHAT_PROVIDER: unsupported-provider/);
  });

  it('rejects unsupported embedding provider values', () => {
    const input: Record<string, string> = createValidInput();
    input.EMBEDDING_PROVIDER = 'invalid-embedding-provider';

    expect(() => parseBackendEnv(input)).toThrowError(/Invalid EMBEDDING_PROVIDER: invalid-embedding-provider/);
  });

  it('rejects ports above 65535', () => {
    const input: Record<string, string> = createValidInput();
    input.PORT = '65536';

    expect(() => parseBackendEnv(input)).toThrowError(/Invalid PORT: 65536/);
  });
  it('rejects google chat provider because runtime supports openai|mock only', () => {
    const input: Record<string, string> = createValidInput();
    input.CHAT_PROVIDER = 'google';

    expect(() => parseBackendEnv(input)).toThrowError(/Invalid CHAT_PROVIDER: google/);
  });

  it('rejects voyage embedding provider because runtime supports openai|mock only', () => {
    const input: Record<string, string> = createValidInput();
    input.EMBEDDING_PROVIDER = 'voyage';

    expect(() => parseBackendEnv(input)).toThrowError(/Invalid EMBEDDING_PROVIDER: voyage/);
  });

  it('requires OPENAI_API_KEY when chat provider is openai', () => {
    const input: Record<string, string> = createValidInput();
    delete input.OPENAI_API_KEY;
    input.EMBEDDING_PROVIDER = 'mock';

    expect(() => parseBackendEnv(input)).toThrowError(/Missing required environment variable: OPENAI_API_KEY/);
  });

  it('requires OPENAI_API_KEY when embedding provider is openai', () => {
    const input: Record<string, string> = createValidInput();
    delete input.OPENAI_API_KEY;
    input.CHAT_PROVIDER = 'mock';

    expect(() => parseBackendEnv(input)).toThrowError(/Missing required environment variable: OPENAI_API_KEY/);
  });

  it('does not require OPENAI_API_KEY when both providers are mock', () => {
    const input: Record<string, string> = createValidInput();
    input.CHAT_PROVIDER = 'mock';
    input.EMBEDDING_PROVIDER = 'mock';
    delete input.OPENAI_API_KEY;

    const parsed = parseBackendEnv(input);
    expect(parsed.openAiApiKey).toBeNull();
  });
});

