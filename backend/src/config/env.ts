import type {ChatProviderName} from '../lib/providers/chatProvider.js';
import type {EmbeddingProviderName} from '../lib/providers/embeddingProvider.js';

const CHAT_PROVIDER_VALUES: readonly ChatProviderName[] = ['openai', 'google', 'anthropic', 'mock'];
const EMBEDDING_PROVIDER_VALUES: readonly EmbeddingProviderName[] = ['openai', 'google', 'voyage', 'mock'];

export interface BackendEnv {
  nodeEnv: string;
  port: number;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  chatProvider: ChatProviderName;
  chatModel: string;
  embeddingProvider: EmbeddingProviderName;
  embeddingModel: string;
  openAiApiKey: string | null;
}

function readRequired(input: NodeJS.ProcessEnv, key: string): string {
  const value = input[key];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value.trim();
}

function readOptional(input: NodeJS.ProcessEnv, key: string): string | null {
  const value = input[key];
  if (!value || !value.trim()) {
    return null;
  }

  return value.trim();
}

function parsePort(rawPort: string | undefined): number {
  if (!rawPort) {
    return 4001;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT: ${rawPort}`);
  }

  return parsed;
}

function parseChatProvider(rawValue: string): ChatProviderName {
  if (!CHAT_PROVIDER_VALUES.includes(rawValue as ChatProviderName)) {
    throw new Error(`Invalid CHAT_PROVIDER: ${rawValue}`);
  }

  return rawValue as ChatProviderName;
}

function parseEmbeddingProvider(rawValue: string): EmbeddingProviderName {
  if (!EMBEDDING_PROVIDER_VALUES.includes(rawValue as EmbeddingProviderName)) {
    throw new Error(`Invalid EMBEDDING_PROVIDER: ${rawValue}`);
  }

  return rawValue as EmbeddingProviderName;
}

export function parseBackendEnv(input: NodeJS.ProcessEnv): BackendEnv {
  const chatProvider = parseChatProvider(readRequired(input, 'CHAT_PROVIDER'));
  const embeddingProvider = parseEmbeddingProvider(readRequired(input, 'EMBEDDING_PROVIDER'));
  const openAiApiKey = readOptional(input, 'OPENAI_API_KEY');
  if ((chatProvider === 'openai' || embeddingProvider === 'openai') && !openAiApiKey) {
    throw new Error('Missing required environment variable: OPENAI_API_KEY');
  }

  return {
    nodeEnv: input.NODE_ENV?.trim() || 'development',
    port: parsePort(input.PORT),
    supabaseUrl: readRequired(input, 'SUPABASE_URL'),
    supabaseAnonKey: readRequired(input, 'SUPABASE_ANON_KEY'),
    supabaseServiceRoleKey: readRequired(input, 'SUPABASE_SERVICE_ROLE_KEY'),
    chatProvider,
    chatModel: readRequired(input, 'CHAT_MODEL'),
    embeddingProvider,
    embeddingModel: readRequired(input, 'EMBEDDING_MODEL'),
    openAiApiKey,
  };
}

let cachedEnv: BackendEnv | null = null;

export function getEnv(): BackendEnv {
  if (!cachedEnv) {
    cachedEnv = parseBackendEnv(process.env);
  }

  return cachedEnv;
}
