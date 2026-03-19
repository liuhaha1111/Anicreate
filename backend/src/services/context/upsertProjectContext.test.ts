import {describe, expect, it, vi} from 'vitest';
import {AuthError} from '../../lib/auth/requireUser.js';
import type {EntitySnapshotRecord} from './buildEntitySnapshots.js';
import {upsertProjectContext} from './upsertProjectContext.js';

function createRequest() {
  return {
    header(name: string) {
      if (name.toLowerCase() === 'authorization') {
        return 'Bearer token-member-a';
      }

      return undefined;
    },
  };
}

function createPayload(projectId: string) {
  return {
    projectId,
    project: {
      id: projectId,
      name: projectId === 'project-a' ? 'Project A' : 'Project B',
      type: 'Series',
      status: 'Active',
      summary: `Summary for ${projectId}`,
      tags: ['story'],
    },
    characters: [
      {
        id: `${projectId}-char-1`,
        projectId,
        name: `Character ${projectId}`,
        role: 'Lead',
        status: 'Draft',
        tags: ['hero'],
        description: `Character description for ${projectId}`,
        styleNotes: 'High contrast silhouette.',
      },
    ],
    scripts: [],
    scenes: [],
    visuals: [],
    assets: [],
  };
}

function createInMemoryStore(initialSnapshots: EntitySnapshotRecord[]) {
  const state = [...initialSnapshots];

  return {
    async replaceProjectSnapshots(projectId: string, nextSnapshots: EntitySnapshotRecord[]) {
      const preserved = state.filter((snapshot) => snapshot.projectId !== projectId);
      state.splice(0, state.length, ...preserved, ...nextSnapshots);
    },
    listSnapshots() {
      return [...state].sort((left, right) => left.id.localeCompare(right.id));
    },
  };
}

describe('upsertProjectContext', () => {
  it('replaces stale snapshots for the synced project', async () => {
    const store = createInMemoryStore([
      {
        id: 'project-a:character:old',
        projectId: 'project-a',
        entityType: 'character',
        entityId: 'old',
        title: 'Old character',
        content: 'stale',
        metadata: {},
      },
    ]);

    const result = await upsertProjectContext(
      {
        request: createRequest(),
        projectId: 'project-a',
        payload: createPayload('project-a'),
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        store,
      },
    );

    expect(result).toEqual({projectId: 'project-a', snapshotCount: 2});
    expect(store.listSnapshots()).toEqual([
      expect.objectContaining({id: 'project-a:character:project-a-char-1'}),
      expect.objectContaining({id: 'project-a:project:project-a'}),
    ]);
  });

  it('does not touch snapshots from another project', async () => {
    const store = createInMemoryStore([
      {
        id: 'project-b:project:project-b',
        projectId: 'project-b',
        entityType: 'project',
        entityId: 'project-b',
        title: 'Project B',
        content: 'keep me',
        metadata: {},
      },
    ]);

    await upsertProjectContext(
      {
        request: createRequest(),
        projectId: 'project-a',
        payload: createPayload('project-a'),
      },
      {
        requireProjectAccessFn: async () => ({
          user: {id: 'user-a'} as never,
          accessToken: 'token-member-a',
          requestClient: {} as never,
          project: {id: 'project-a', studioId: 'studio-a'},
        }),
        store,
      },
    );

    expect(store.listSnapshots()).toEqual([
      expect.objectContaining({id: 'project-a:character:project-a-char-1'}),
      expect.objectContaining({id: 'project-a:project:project-a'}),
      expect.objectContaining({id: 'project-b:project:project-b', content: 'keep me'}),
    ]);
  });

  it('rejects payload entities that belong to another project', async () => {
    const store = {
      replaceProjectSnapshots: vi.fn(),
    };
    const payload = createPayload('project-a');
    payload.characters[0].projectId = 'project-b';

    await expect(
      upsertProjectContext(
        {
          request: createRequest(),
          projectId: 'project-a',
          payload,
        },
        {
          requireProjectAccessFn: async () => ({
            user: {id: 'user-a'} as never,
            accessToken: 'token-member-a',
            requestClient: {} as never,
            project: {id: 'project-a', studioId: 'studio-a'},
          }),
          store,
        },
      ),
    ).rejects.toEqual(new AuthError(400, 'Context payload contains entities from another project'));

    expect(store.replaceProjectSnapshots).not.toHaveBeenCalled();
  });

  it('rejects malformed context payloads before touching auth or storage', async () => {
    const store = {
      replaceProjectSnapshots: vi.fn(),
    };
    const requireProjectAccessFn = vi.fn();
    const payload = createPayload('project-a') as Record<string, unknown>;
    payload.characters = null;

    await expect(
      upsertProjectContext(
        {
          request: createRequest(),
          projectId: 'project-a',
          payload: payload as never,
        },
        {
          requireProjectAccessFn,
          store,
        },
      ),
    ).rejects.toEqual(new AuthError(400, 'Invalid context payload'));

    expect(requireProjectAccessFn).not.toHaveBeenCalled();
    expect(store.replaceProjectSnapshots).not.toHaveBeenCalled();
  });

  it('rejects users without project access', async () => {
    const store = {
      replaceProjectSnapshots: vi.fn(),
    };

    await expect(
      upsertProjectContext(
        {
          request: createRequest(),
          projectId: 'project-a',
          payload: createPayload('project-a'),
        },
        {
          requireProjectAccessFn: async () => {
            throw new AuthError(403, 'Project access denied');
          },
          store,
        },
      ),
    ).rejects.toEqual(new AuthError(403, 'Project access denied'));

    expect(store.replaceProjectSnapshots).not.toHaveBeenCalled();
  });
});


