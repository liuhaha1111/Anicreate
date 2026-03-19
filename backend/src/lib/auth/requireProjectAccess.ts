import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {getAdminSupabaseClient} from '../supabase/adminClient.js';
import {requireUser, type RequireUserDeps, type RequireUserResult, AuthError} from './requireUser.js';

interface ProjectRow {
  id: string;
  studio_id: string;
}

interface StudioMemberRow {
  studio_id: string;
  user_id: string;
}

export interface ProjectAccessResult extends RequireUserResult {
  project: {
    id: string;
    studioId: string;
  };
}

export interface RequireProjectAccessDeps extends RequireUserDeps {
  requireUserFn?: (
    request: Pick<Request, 'header'>,
    deps: RequireUserDeps,
  ) => Promise<RequireUserResult>;
  getAdminClient?: () => SupabaseClient;
}

export async function requireProjectAccess(
  request: Pick<Request, 'header'>,
  projectId: string,
  deps: RequireProjectAccessDeps = {},
): Promise<ProjectAccessResult> {
  if (!projectId || !projectId.trim()) {
    throw new AuthError(400, 'Project id is required');
  }

  const userContext = await (deps.requireUserFn ?? requireUser)(request, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
  });

  const adminClient = (deps.getAdminClient ?? getAdminSupabaseClient)();
  const {data: project, error: projectError} = await adminClient
    .from('projects')
    .select('id,studio_id')
    .eq('id', projectId)
    .maybeSingle<ProjectRow>();

  if (projectError) {
    throw new AuthError(500, `Failed to load project membership: ${projectError.message}`);
  }

  if (!project) {
    throw new AuthError(403, 'Project access denied');
  }

  const {data: membership, error: membershipError} = await adminClient
    .from('studio_members')
    .select('studio_id,user_id')
    .eq('studio_id', project.studio_id)
    .eq('user_id', userContext.user.id)
    .maybeSingle<StudioMemberRow>();

  if (membershipError) {
    throw new AuthError(500, `Failed to validate studio membership: ${membershipError.message}`);
  }

  if (!membership) {
    throw new AuthError(403, 'Project access denied');
  }

  return {
    ...userContext,
    project: {
      id: project.id,
      studioId: project.studio_id,
    },
  };
}

export {AuthError};
