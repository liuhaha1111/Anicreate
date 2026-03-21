import type {
  AppState,
  Asset,
  Character,
  Project,
  QaMessage,
  QaSession,
  Scene,
  Script,
  ViewId,
  Visual,
} from '@/types/app';

type ProjectLinkKey = 'characterIds' | 'scriptIds' | 'visualIds' | 'assetIds' | 'qaSessionIds';

export type AppAction =
  | {type: 'SET_CURRENT_VIEW'; view: ViewId}
  | {type: 'SET_CURRENT_PROJECT'; projectId: string | null}
  | {type: 'SET_GLOBAL_SEARCH'; value: string}
  | {type: 'UPSERT_PROJECT'; project: Project}
  | {type: 'DELETE_PROJECT'; projectId: string}
  | {type: 'UPSERT_CHARACTER'; character: Character}
  | {type: 'DELETE_CHARACTER'; characterId: string}
  | {type: 'UPSERT_SCRIPT'; script: Script}
  | {type: 'DELETE_SCRIPT'; scriptId: string}
  | {type: 'UPSERT_SCENE'; scene: Scene}
  | {type: 'DELETE_SCENE'; sceneId: string}
  | {type: 'UPSERT_VISUAL'; visual: Visual}
  | {type: 'DELETE_VISUAL'; visualId: string}
  | {type: 'UPSERT_QA_SESSION'; qaSession: QaSession}
  | {type: 'DELETE_QA_SESSION'; qaSessionId: string}
  | {type: 'UPSERT_QA_MESSAGE'; qaMessage: QaMessage}
  | {type: 'DELETE_QA_MESSAGE'; qaMessageId: string}
  | {type: 'UPSERT_ASSET'; asset: Asset}
  | {type: 'DELETE_ASSET'; assetId: string};

function withoutValue(values: string[], value: string) {
  return values.filter((entry) => entry !== value);
}

function withUniqueValue(values: string[], value: string) {
  return values.includes(value) ? values : [...values, value];
}

function linkProjectEntity(
  projects: Record<string, Project>,
  projectId: string,
  key: ProjectLinkKey,
  entityId: string,
  updatedAt: string,
) {
  if (!projects[projectId]) {
    return projects;
  }

  return {
    ...projects,
    [projectId]: {
      ...projects[projectId],
      [key]: withUniqueValue(projects[projectId][key], entityId),
      lastUpdated: updatedAt,
    },
  };
}

function unlinkProjectEntity(
  projects: Record<string, Project>,
  projectId: string,
  key: ProjectLinkKey,
  entityId: string,
  updatedAt: string,
) {
  if (!projects[projectId]) {
    return projects;
  }

  return {
    ...projects,
    [projectId]: {
      ...projects[projectId],
      [key]: withoutValue(projects[projectId][key], entityId),
      lastUpdated: updatedAt,
    },
  };
}

function linkSceneToScript(scripts: Record<string, Script>, scriptId: string, sceneId: string, updatedAt: string) {
  if (!scripts[scriptId]) {
    return scripts;
  }

  return {
    ...scripts,
    [scriptId]: {
      ...scripts[scriptId],
      sceneIds: withUniqueValue(scripts[scriptId].sceneIds, sceneId),
      updatedAt,
    },
  };
}

function unlinkSceneFromScript(scripts: Record<string, Script>, scriptId: string, sceneId: string, updatedAt: string) {
  if (!scripts[scriptId]) {
    return scripts;
  }

  return {
    ...scripts,
    [scriptId]: {
      ...scripts[scriptId],
      sceneIds: withoutValue(scripts[scriptId].sceneIds, sceneId),
      updatedAt,
    },
  };
}

function linkMessageToSession(
  qaSessions: Record<string, QaSession>,
  sessionId: string,
  messageId: string,
  updatedAt: string,
) {
  if (!qaSessions[sessionId]) {
    return qaSessions;
  }

  return {
    ...qaSessions,
    [sessionId]: {
      ...qaSessions[sessionId],
      messageIds: withUniqueValue(qaSessions[sessionId].messageIds, messageId),
      updatedAt,
    },
  };
}

function unlinkMessageFromSession(
  qaSessions: Record<string, QaSession>,
  sessionId: string,
  messageId: string,
  updatedAt: string,
) {
  if (!qaSessions[sessionId]) {
    return qaSessions;
  }

  return {
    ...qaSessions,
    [sessionId]: {
      ...qaSessions[sessionId],
      messageIds: withoutValue(qaSessions[sessionId].messageIds, messageId),
      updatedAt,
    },
  };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CURRENT_VIEW':
      return {
        ...state,
        ui: {
          ...state.ui,
          currentView: action.view,
        },
      };
    case 'SET_CURRENT_PROJECT':
      return {
        ...state,
        ui: {
          ...state.ui,
          currentProjectId: action.projectId,
        },
      };
    case 'SET_GLOBAL_SEARCH':
      return {
        ...state,
        ui: {
          ...state.ui,
          globalSearch: action.value,
        },
      };
    case 'UPSERT_PROJECT': {
      const nextProjects = {
        ...state.entities.projects,
        [action.project.id]: action.project,
      };

      return {
        ...state,
        ui: {
          ...state.ui,
          currentProjectId: action.project.id,
        },
        entities: {
          ...state.entities,
          projects: nextProjects,
        },
      };
    }
    case 'DELETE_PROJECT': {
      if (!state.entities.projects[action.projectId]) {
        return state;
      }

      const nextProjects = {...state.entities.projects};
      delete nextProjects[action.projectId];

      const deletedScriptIds = new Set(
        Object.values(state.entities.scripts)
          .filter((script) => script.projectId === action.projectId)
          .map((script) => script.id),
      );
      const deletedSessionIds = new Set(
        Object.values(state.entities.qaSessions)
          .filter((qaSession) => qaSession.projectId === action.projectId)
          .map((qaSession) => qaSession.id),
      );

      const nextCharacters = Object.fromEntries(
        Object.entries(state.entities.characters).filter(([, character]) => character.projectId !== action.projectId),
      );
      const nextScripts = Object.fromEntries(
        Object.entries(state.entities.scripts).filter(([, script]) => script.projectId !== action.projectId),
      );
      const nextScenes = Object.fromEntries(
        Object.entries(state.entities.scenes).filter(
          ([, scene]) => scene.projectId !== action.projectId && !deletedScriptIds.has(scene.scriptId),
        ),
      );
      const nextVisuals = Object.fromEntries(
        Object.entries(state.entities.visuals).filter(([, visual]) => visual.projectId !== action.projectId),
      );
      const nextQaSessions = Object.fromEntries(
        Object.entries(state.entities.qaSessions).filter(([, qaSession]) => qaSession.projectId !== action.projectId),
      );
      const nextQaMessages = Object.fromEntries(
        Object.entries(state.entities.qaMessages).filter(
          ([, qaMessage]) => qaMessage.projectId !== action.projectId && !deletedSessionIds.has(qaMessage.sessionId),
        ),
      );
      const nextAssets = Object.fromEntries(
        Object.entries(state.entities.assets).filter(([, asset]) => asset.projectId !== action.projectId),
      );
      const fallbackProjectId =
        state.ui.currentProjectId === action.projectId
          ? Object.values(nextProjects).sort((left, right) => right.lastUpdated.localeCompare(left.lastUpdated))[0]?.id ?? null
          : state.ui.currentProjectId;

      return {
        ...state,
        ui: {
          ...state.ui,
          currentProjectId: fallbackProjectId,
        },
        entities: {
          ...state.entities,
          projects: nextProjects,
          characters: nextCharacters,
          scripts: nextScripts,
          scenes: nextScenes,
          visuals: nextVisuals,
          qaSessions: nextQaSessions,
          qaMessages: nextQaMessages,
          assets: nextAssets,
        },
      };
    }
    case 'UPSERT_CHARACTER': {
      const nextCharacter = action.character;
      const previousCharacter = state.entities.characters[nextCharacter.id];
      let nextProjects = {...state.entities.projects};

      if (previousCharacter) {
        nextProjects = unlinkProjectEntity(nextProjects, previousCharacter.projectId, 'characterIds', nextCharacter.id, nextCharacter.updatedAt);
      }

      nextProjects = linkProjectEntity(nextProjects, nextCharacter.projectId, 'characterIds', nextCharacter.id, nextCharacter.updatedAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: nextProjects,
          characters: {
            ...state.entities.characters,
            [nextCharacter.id]: nextCharacter,
          },
        },
      };
    }
    case 'DELETE_CHARACTER': {
      const character = state.entities.characters[action.characterId];
      if (!character) {
        return state;
      }

      const nextCharacters = {...state.entities.characters};
      delete nextCharacters[action.characterId];

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: unlinkProjectEntity(
            state.entities.projects,
            character.projectId,
            'characterIds',
            action.characterId,
            new Date().toISOString(),
          ),
          characters: nextCharacters,
        },
      };
    }
    case 'UPSERT_SCRIPT': {
      const nextScript = action.script;
      const previousScript = state.entities.scripts[nextScript.id];
      let nextProjects = {...state.entities.projects};

      if (previousScript) {
        nextProjects = unlinkProjectEntity(nextProjects, previousScript.projectId, 'scriptIds', nextScript.id, nextScript.updatedAt);
      }

      nextProjects = linkProjectEntity(nextProjects, nextScript.projectId, 'scriptIds', nextScript.id, nextScript.updatedAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: nextProjects,
          scripts: {
            ...state.entities.scripts,
            [nextScript.id]: nextScript,
          },
        },
      };
    }
    case 'DELETE_SCRIPT': {
      const script = state.entities.scripts[action.scriptId];
      if (!script) {
        return state;
      }

      const nextScripts = {...state.entities.scripts};
      delete nextScripts[action.scriptId];

      const nextScenes = {...state.entities.scenes};
      for (const scene of Object.values(nextScenes)) {
        if (scene.scriptId === action.scriptId) {
          delete nextScenes[scene.id];
        }
      }

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: unlinkProjectEntity(
            state.entities.projects,
            script.projectId,
            'scriptIds',
            action.scriptId,
            new Date().toISOString(),
          ),
          scripts: nextScripts,
          scenes: nextScenes,
        },
      };
    }
    case 'UPSERT_SCENE': {
      const nextScene = action.scene;
      const previousScene = state.entities.scenes[nextScene.id];
      let nextScripts = {...state.entities.scripts};

      if (previousScene) {
        nextScripts = unlinkSceneFromScript(nextScripts, previousScene.scriptId, nextScene.id, nextScene.updatedAt);
      }

      nextScripts = linkSceneToScript(nextScripts, nextScene.scriptId, nextScene.id, nextScene.updatedAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          scripts: nextScripts,
          scenes: {
            ...state.entities.scenes,
            [nextScene.id]: nextScene,
          },
        },
      };
    }
    case 'DELETE_SCENE': {
      const scene = state.entities.scenes[action.sceneId];
      if (!scene) {
        return state;
      }

      const nextScenes = {...state.entities.scenes};
      delete nextScenes[action.sceneId];

      return {
        ...state,
        entities: {
          ...state.entities,
          scripts: unlinkSceneFromScript(
            state.entities.scripts,
            scene.scriptId,
            action.sceneId,
            new Date().toISOString(),
          ),
          scenes: nextScenes,
        },
      };
    }
    case 'UPSERT_VISUAL': {
      const nextVisual = action.visual;
      const previousVisual = state.entities.visuals[nextVisual.id];
      let nextProjects = {...state.entities.projects};

      if (previousVisual) {
        nextProjects = unlinkProjectEntity(nextProjects, previousVisual.projectId, 'visualIds', nextVisual.id, nextVisual.updatedAt);
      }

      nextProjects = linkProjectEntity(nextProjects, nextVisual.projectId, 'visualIds', nextVisual.id, nextVisual.updatedAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: nextProjects,
          visuals: {
            ...state.entities.visuals,
            [nextVisual.id]: nextVisual,
          },
        },
      };
    }
    case 'DELETE_VISUAL': {
      const visual = state.entities.visuals[action.visualId];
      if (!visual) {
        return state;
      }

      const nextVisuals = {...state.entities.visuals};
      delete nextVisuals[action.visualId];

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: unlinkProjectEntity(
            state.entities.projects,
            visual.projectId,
            'visualIds',
            action.visualId,
            new Date().toISOString(),
          ),
          visuals: nextVisuals,
        },
      };
    }
    case 'UPSERT_QA_SESSION': {
      const nextQaSession = action.qaSession;
      const previousQaSession = state.entities.qaSessions[nextQaSession.id];
      let nextProjects = {...state.entities.projects};

      if (previousQaSession) {
        nextProjects = unlinkProjectEntity(nextProjects, previousQaSession.projectId, 'qaSessionIds', nextQaSession.id, nextQaSession.updatedAt);
      }

      nextProjects = linkProjectEntity(nextProjects, nextQaSession.projectId, 'qaSessionIds', nextQaSession.id, nextQaSession.updatedAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: nextProjects,
          qaSessions: {
            ...state.entities.qaSessions,
            [nextQaSession.id]: nextQaSession,
          },
        },
      };
    }
    case 'DELETE_QA_SESSION': {
      const qaSession = state.entities.qaSessions[action.qaSessionId];
      if (!qaSession) {
        return state;
      }

      const nextQaSessions = {...state.entities.qaSessions};
      delete nextQaSessions[action.qaSessionId];

      const nextQaMessages = {...state.entities.qaMessages};
      for (const qaMessage of Object.values(nextQaMessages)) {
        if (qaMessage.sessionId === action.qaSessionId) {
          delete nextQaMessages[qaMessage.id];
        }
      }

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: unlinkProjectEntity(
            state.entities.projects,
            qaSession.projectId,
            'qaSessionIds',
            action.qaSessionId,
            new Date().toISOString(),
          ),
          qaSessions: nextQaSessions,
          qaMessages: nextQaMessages,
        },
      };
    }
    case 'UPSERT_QA_MESSAGE': {
      const nextQaMessage = action.qaMessage;
      const previousQaMessage = state.entities.qaMessages[nextQaMessage.id];
      let nextQaSessions = {...state.entities.qaSessions};

      if (previousQaMessage) {
        nextQaSessions = unlinkMessageFromSession(
          nextQaSessions,
          previousQaMessage.sessionId,
          nextQaMessage.id,
          nextQaMessage.createdAt,
        );
      }

      nextQaSessions = linkMessageToSession(nextQaSessions, nextQaMessage.sessionId, nextQaMessage.id, nextQaMessage.createdAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          qaSessions: nextQaSessions,
          qaMessages: {
            ...state.entities.qaMessages,
            [nextQaMessage.id]: nextQaMessage,
          },
        },
      };
    }
    case 'DELETE_QA_MESSAGE': {
      const qaMessage = state.entities.qaMessages[action.qaMessageId];
      if (!qaMessage) {
        return state;
      }

      const nextQaMessages = {...state.entities.qaMessages};
      delete nextQaMessages[action.qaMessageId];

      return {
        ...state,
        entities: {
          ...state.entities,
          qaSessions: unlinkMessageFromSession(
            state.entities.qaSessions,
            qaMessage.sessionId,
            action.qaMessageId,
            new Date().toISOString(),
          ),
          qaMessages: nextQaMessages,
        },
      };
    }
    case 'UPSERT_ASSET': {
      const nextAsset = action.asset;
      const previousAsset = state.entities.assets[nextAsset.id];
      let nextProjects = {...state.entities.projects};

      if (previousAsset) {
        nextProjects = unlinkProjectEntity(nextProjects, previousAsset.projectId, 'assetIds', nextAsset.id, nextAsset.updatedAt);
      }

      nextProjects = linkProjectEntity(nextProjects, nextAsset.projectId, 'assetIds', nextAsset.id, nextAsset.updatedAt);

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: nextProjects,
          assets: {
            ...state.entities.assets,
            [nextAsset.id]: nextAsset,
          },
        },
      };
    }
    case 'DELETE_ASSET': {
      const asset = state.entities.assets[action.assetId];
      if (!asset) {
        return state;
      }

      const nextAssets = {...state.entities.assets};
      delete nextAssets[action.assetId];

      return {
        ...state,
        entities: {
          ...state.entities,
          projects: unlinkProjectEntity(
            state.entities.projects,
            asset.projectId,
            'assetIds',
            action.assetId,
            new Date().toISOString(),
          ),
          assets: nextAssets,
        },
      };
    }
    default:
      return state;
  }
}

