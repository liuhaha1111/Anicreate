import type {SupabaseClient} from '@supabase/supabase-js';
import type {Request} from 'express';
import {
  AuthError,
  requireProjectAccess,
  type ProjectAccessResult,
  type RequireProjectAccessDeps,
} from '../../lib/auth/requireProjectAccess.js';
import {
  buildEntitySnapshots,
  type BuildEntitySnapshotsInput,
  type EntitySnapshotRecord,
} from './buildEntitySnapshots.js';

export interface UpsertProjectContextInput {
  request: Pick<Request, 'header'>;
  projectId: string;
  payload: BuildEntitySnapshotsInput;
}

export interface UpsertProjectContextResult {
  projectId: string;
  snapshotCount: number;
}

export interface ProjectContextStore {
  replaceProjectSnapshots(
    projectId: string,
    snapshots: EntitySnapshotRecord[],
    requestClient?: SupabaseClient,
  ): Promise<void>;
}

export interface UpsertProjectContextDeps extends RequireProjectAccessDeps {
  requireProjectAccessFn?: (
    request: Pick<Request, 'header'>,
    projectId: string,
    deps: RequireProjectAccessDeps,
  ) => Promise<ProjectAccessResult>;
  buildEntitySnapshotsFn?: (input: BuildEntitySnapshotsInput) => EntitySnapshotRecord[];
  store?: ProjectContextStore;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidPayload(payload: unknown): payload is BuildEntitySnapshotsInput {
  if (!isObject(payload)) {
    return false;
  }

  if (!Array.isArray(payload.characters) || !Array.isArray(payload.scripts) || !Array.isArray(payload.scenes)) {
    return false;
  }

  if (!Array.isArray(payload.visuals) || !Array.isArray(payload.assets)) {
    return false;
  }

  if (!isObject(payload.project)) {
    return false;
  }

  return typeof payload.projectId === 'string' && typeof payload.project.id === 'string';
}

function payloadHasForeignProjectEntities(payload: BuildEntitySnapshotsInput, projectId: string) {
  return [
    ...payload.characters.map((character) => character.projectId),
    ...payload.scripts.map((script) => script.projectId),
    ...payload.scenes.map((scene) => scene.projectId),
    ...payload.visuals.map((visual) => visual.projectId),
    ...payload.assets.map((asset) => asset.projectId),
  ].some((entityProjectId) => entityProjectId !== projectId);
}

const defaultProjectContextStore: ProjectContextStore = {
  async replaceProjectSnapshots(projectId, snapshots, requestClient) {
    if (!requestClient) {
      throw new AuthError(500, 'Missing request-scoped Supabase client');
    }

    const rows = snapshots.map((snapshot) => ({
      id: snapshot.id,
      project_id: snapshot.projectId,
      entity_type: snapshot.entityType,
      entity_id: snapshot.entityId,
      title: snapshot.title,
      content: snapshot.content,
      metadata: snapshot.metadata,
    }));

    if (rows.length > 0) {
      const {error: upsertError} = await requestClient
        .from('entity_snapshots')
        .upsert(rows, {onConflict: 'project_id,entity_type,entity_id'});

      if (upsertError) {
        throw new AuthError(500, `Failed to upsert entity snapshots: ${upsertError.message}`);
      }

      const serializedIds = `(${rows.map((row) => JSON.stringify(row.id)).join(',')})`;
      const {error: deleteError} = await requestClient
        .from('entity_snapshots')
        .delete()
        .eq('project_id', projectId)
        .not('id', 'in', serializedIds);

      if (deleteError) {
        throw new AuthError(500, `Failed to prune stale entity snapshots: ${deleteError.message}`);
      }

      return;
    }

    const {error: deleteAllError} = await requestClient.from('entity_snapshots').delete().eq('project_id', projectId);
    if (deleteAllError) {
      throw new AuthError(500, `Failed to clear entity snapshots: ${deleteAllError.message}`);
    }
  },
};

export async function upsertProjectContext(
  input: UpsertProjectContextInput,
  deps: UpsertProjectContextDeps = {},
): Promise<UpsertProjectContextResult> {
  if (!input.projectId?.trim()) {
    throw new AuthError(400, 'Project id is required');
  }

  if (!isValidPayload(input.payload)) {
    throw new AuthError(400, 'Invalid context payload');
  }

  if (input.payload.projectId !== input.projectId || input.payload.project.id !== input.projectId) {
    throw new AuthError(400, 'Project payload does not match request project');
  }

  if (payloadHasForeignProjectEntities(input.payload, input.projectId)) {
    throw new AuthError(400, 'Context payload contains entities from another project');
  }

  const access = await (deps.requireProjectAccessFn ?? requireProjectAccess)(input.request, input.projectId, {
    getAdminClient: deps.getAdminClient,
    createRequestClient: deps.createRequestClient,
    requireUserFn: deps.requireUserFn,
  });

  const snapshots = (deps.buildEntitySnapshotsFn ?? buildEntitySnapshots)(input.payload);
  await (deps.store ?? defaultProjectContextStore).replaceProjectSnapshots(
    access.project.id,
    snapshots,
    access.requestClient,
  );

  return {
    projectId: access.project.id,
    snapshotCount: snapshots.length,
  };
}
