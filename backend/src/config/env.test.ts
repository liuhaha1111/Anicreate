import assert from 'node:assert/strict';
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

function runTest(name: string, execute: () => void) {
  try {
    execute();
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`not ok - ${name}`);
    throw error;
  }
}

runTest('parseBackendEnv validates required variables', () => {
  const input: Record<string, string> = createValidInput();
  delete input.SUPABASE_URL;

  assert.throws(
    () => parseBackendEnv(input),
    /Missing required environment variable: SUPABASE_URL/,
  );
});

runTest('parseBackendEnv rejects unsupported chat provider values', () => {
  const input: Record<string, string> = createValidInput();
  input.CHAT_PROVIDER = 'unsupported-provider';

  assert.throws(
    () => parseBackendEnv(input),
    /Invalid CHAT_PROVIDER: unsupported-provider/,
  );
});

runTest('parseBackendEnv rejects unsupported embedding provider values', () => {
  const input: Record<string, string> = createValidInput();
  input.EMBEDDING_PROVIDER = 'invalid-embedding-provider';

  assert.throws(
    () => parseBackendEnv(input),
    /Invalid EMBEDDING_PROVIDER: invalid-embedding-provider/,
  );
});
