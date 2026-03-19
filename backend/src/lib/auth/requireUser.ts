import type {User, SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {getAdminSupabaseClient} from '../supabase/adminClient.js';
import {createRequestSupabaseClient, getBearerToken, type RequestWithHeaders} from '../supabase/requestClient.js';

export class AuthError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
  }
}

export interface RequireUserResult {
  user: User;
  accessToken: string;
  requestClient: SupabaseClient;
}

export interface RequireUserDeps {
  getAdminClient?: () => SupabaseClient;
  createRequestClient?: (accessToken: string) => SupabaseClient;
}

export async function requireUser(
  request: RequestWithHeaders | Pick<Request, 'header'>,
  deps: RequireUserDeps = {},
): Promise<RequireUserResult> {
  const accessToken = getBearerToken(request);
  if (!accessToken) {
    throw new AuthError(401, 'Missing bearer token');
  }

  const adminClient = (deps.getAdminClient ?? getAdminSupabaseClient)();
  const {data, error} = await adminClient.auth.getUser(accessToken);
  if (error || !data.user) {
    throw new AuthError(401, 'Invalid or expired access token');
  }

  const requestClient = (deps.createRequestClient ?? createRequestSupabaseClient)(accessToken);

  return {
    user: data.user,
    accessToken,
    requestClient,
  };
}
