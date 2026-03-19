import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import {getEnv} from '../../config/env.js';

let cachedAdminClient: SupabaseClient | null = null;

export function createAdminSupabaseClient(): SupabaseClient {
  const env = getEnv();

  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function getAdminSupabaseClient(): SupabaseClient {
  if (!cachedAdminClient) {
    cachedAdminClient = createAdminSupabaseClient();
  }

  return cachedAdminClient;
}
