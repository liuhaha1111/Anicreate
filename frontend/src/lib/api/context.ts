import type {HttpClient} from './http';

export interface ProjectContextSyncPayload {
  project: Record<string, unknown>;
  characters?: Array<Record<string, unknown>>;
  scripts?: Array<Record<string, unknown>>;
  scenes?: Array<Record<string, unknown>>;
  visuals?: Array<Record<string, unknown>>;
  assets?: Array<Record<string, unknown>>;
}

export function createContextApi(client: HttpClient) {
  return {
    syncProjectContext(projectId: string, payload: ProjectContextSyncPayload) {
      return client.request<{snapshotCount: number}>(`/api/projects/${projectId}/context/sync`, {
        method: 'POST',
        body: payload,
      });
    },
  };
}
