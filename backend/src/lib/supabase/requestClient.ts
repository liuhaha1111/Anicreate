import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {getEnv} from '../../config/env.js';

export type RequestWithHeaders = Pick<Request, 'header'>;

export function getBearerToken(request: RequestWithHeaders): string | null {
  const rawAuthorization = request.header('authorization') ?? request.header('Authorization');
  if (!rawAuthorization) {
    return null;
  }

  const match = rawAuthorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) {
    return null;
  }

  return match[1].trim();
}

export function createRequestSupabaseClient(accessToken: string): SupabaseClient {
  const env = getEnv();

  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    accessToken: async () => accessToken,
  });
}
