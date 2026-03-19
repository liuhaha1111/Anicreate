import {describe, expect, it} from 'vitest';
import {parseBackendEnv} from './env.js';

function createValidInput() {
  return {
    NODE_ENV: 'test',
    PORT: '4100',
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
    CHAT_PROVIDER: 'openai',
    CHAT_MODEL: 'gpt-5-mini',
    EMBEDDING_PROVIDER: 'openai',
    EMBEDDING_MODEL: 'text-embedding-3-small',
  };
}

describe('parseBackendEnv', () => {
  it('validates required variables', () => {
    const input: Record<string, string> = createValidInput();
    delete input.SUPABASE_URL;

    expect(() => parseBackendEnv(input)).toThrowError(/Missing required environment variable: SUPABASE_URL/);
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
});
