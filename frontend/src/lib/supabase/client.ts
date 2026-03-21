import {
  createClient,
  type Session,
} from '@supabase/supabase-js';

export type AuthSession = Session;

export interface SupabaseBrowserClient {
  auth: {
    getSession: () => Promise<{data: {session: AuthSession | null}; error: {message: string} | null}>;
    onAuthStateChange: (
      callback: (event: string, session: AuthSession | null) => void,
    ) => {data: {subscription: {unsubscribe: () => void}}};
  };
  storage?: {
    from: (bucket: string) => {
      upload: (
        path: string,
        fileBody: File,
        options?: {contentType?: string; upsert?: boolean},
      ) => Promise<{data: {path: string} | null; error: {message: string} | null}>;
    };
  };
}

let browserClient: SupabaseBrowserClient | null = null;

function readRequiredViteEnv(key: string) {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  if (!value || !value.trim()) {
    throw new Error(`Missing required frontend environment variable: ${key}`);
  }

  return value.trim();
}

export function createSupabaseBrowserClient(): SupabaseBrowserClient {
  return createClient(
    readRequiredViteEnv('VITE_SUPABASE_URL'),
    readRequiredViteEnv('VITE_SUPABASE_ANON_KEY'),
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    },
  );
}

export function getSupabaseBrowserClient() {
  if (!browserClient) {
    browserClient = createSupabaseBrowserClient();
  }

  return browserClient;
}
