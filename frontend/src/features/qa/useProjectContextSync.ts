import {useRef} from 'react';
import type {ProjectContextSyncPayload} from '@/lib/api/context';

export default function useProjectContextSync(
  syncProjectContext: (projectId: string, payload: ProjectContextSyncPayload) => Promise<{snapshotCount: number}>,
) {
  const syncedProjectIds = useRef(new Set<string>());

  return {
    async syncIfNeeded(projectId: string, payload: ProjectContextSyncPayload) {
      if (syncedProjectIds.current.has(projectId)) {
        return;
      }

      await syncProjectContext(projectId, payload);
      syncedProjectIds.current.add(projectId);
    },
    invalidate(projectId: string) {
      syncedProjectIds.current.delete(projectId);
    },
  };
}
