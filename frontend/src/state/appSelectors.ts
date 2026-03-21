import type {
  AppState,
  Asset,
  Character,
  Project,
  QaMessage,
  QaSession,
  Scene,
  Script,
  Visual,
} from '@/types/app';

export function selectCurrentView(state: AppState) {
  return state.ui.currentView;
}

export function selectCurrentProjectId(state: AppState) {
  return state.ui.currentProjectId;
}

export function selectGlobalSearch(state: AppState) {
  return state.ui.globalSearch;
}

export function selectProjects(state: AppState): Project[] {
  return Object.values(state.entities.projects).sort((left, right) => right.lastUpdated.localeCompare(left.lastUpdated));
}

export function selectProjectById(state: AppState, projectId: string | null) {
  return projectId ? state.entities.projects[projectId] ?? null : null;
}

export function selectCurrentProject(state: AppState) {
  return selectProjectById(state, state.ui.currentProjectId);
}

export function selectRecentProjects(state: AppState, limit = 4) {
  return selectProjects(state).slice(0, limit);
}

export function selectCharacters(state: AppState): Character[] {
  return Object.values(state.entities.characters).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function selectCharactersByProject(state: AppState, projectId: string | null) {
  if (!projectId) {
    return [];
  }

  return selectCharacters(state).filter((character) => character.projectId === projectId);
}

export function selectScripts(state: AppState): Script[] {
  return Object.values(state.entities.scripts).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function selectScriptsByProject(state: AppState, projectId: string | null) {
  if (!projectId) {
    return [];
  }

  return selectScripts(state).filter((script) => script.projectId === projectId);
}

export function selectScenes(state: AppState): Scene[] {
  return Object.values(state.entities.scenes).sort((left, right) => left.order - right.order || left.updatedAt.localeCompare(right.updatedAt));
}

export function selectScenesByScript(state: AppState, scriptId: string | null) {
  if (!scriptId) {
    return [];
  }

  return selectScenes(state).filter((scene) => scene.scriptId === scriptId);
}

export function selectVisuals(state: AppState): Visual[] {
  return Object.values(state.entities.visuals).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function selectVisualsByProject(state: AppState, projectId: string | null) {
  if (!projectId) {
    return [];
  }

  return selectVisuals(state).filter((visual) => visual.projectId === projectId);
}

export function selectQaSessions(state: AppState): QaSession[] {
  return Object.values(state.entities.qaSessions).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function selectQaSessionsByProject(state: AppState, projectId: string | null) {
  if (!projectId) {
    return [];
  }

  return selectQaSessions(state).filter((qaSession) => qaSession.projectId === projectId);
}

export function selectQaMessages(state: AppState): QaMessage[] {
  return Object.values(state.entities.qaMessages).sort((left, right) => left.createdAt.localeCompare(right.createdAt));
}

export function selectQaMessagesBySession(state: AppState, sessionId: string | null) {
  if (!sessionId) {
    return [];
  }

  return selectQaMessages(state).filter((qaMessage) => qaMessage.sessionId === sessionId);
}

export function selectAssets(state: AppState): Asset[] {
  return Object.values(state.entities.assets).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function selectAssetsByProject(state: AppState, projectId: string | null) {
  if (!projectId) {
    return [];
  }

  return selectAssets(state).filter((asset) => asset.projectId === projectId);
}

export function selectProjectStats(state: AppState, projectId: string | null) {
  return {
    characters: selectCharactersByProject(state, projectId).length,
    scripts: selectScriptsByProject(state, projectId).length,
    visuals: selectVisualsByProject(state, projectId).length,
    assets: selectAssetsByProject(state, projectId).length,
    qaSessions: selectQaSessionsByProject(state, projectId).length,
  };
}
