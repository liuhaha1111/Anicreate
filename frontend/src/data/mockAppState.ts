import type {AppState} from '@/types/app';

export const APP_STATE_STORAGE_KEY = 'anicreate.app-state';
export const APP_STATE_SCHEMA_VERSION = 2;

export const DEFAULT_APP_STATE: AppState = {
  schemaVersion: APP_STATE_SCHEMA_VERSION,
  ui: {
    currentView: 'dashboard',
    currentProjectId: 'project-star-harbor',
    globalSearch: '',
  },
  entities: {
    projects: {
      'project-star-harbor': {
        id: 'project-star-harbor',
        name: 'Star Harbor Chronicle',
        type: '3D Sci-Fi',
        status: 'In Production',
        progress: 65,
        role: 'Writer / Art',
        summary: 'A scrappy mechanic becomes the last keeper of a drifting war machine.',
        coverImage: 'https://picsum.photos/seed/scifi/400/225',
        tags: ['mecha', 'space', 'cinematic'],
        teamSize: 5,
        lastUpdated: '2026-03-18T10:00:00.000Z',
        characterIds: [],
        scriptIds: [],
        visualIds: [],
        assetIds: [],
        qaSessionIds: [],
      },
    },
    characters: {},
    scripts: {},
    scenes: {},
    visuals: {},
    qaSessions: {},
    qaMessages: {},
    assets: {},
  },
};
