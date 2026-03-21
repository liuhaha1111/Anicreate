import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from 'react';
import {loadAppState, saveAppState} from '@/lib/storage';
import {appReducer} from '@/state/appReducer';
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

interface AppStateActions {
  setCurrentView: (view: ViewId) => void;
  setCurrentProject: (projectId: string | null) => void;
  setGlobalSearch: (value: string) => void;
  upsertProject: (project: Project) => void;
  deleteProject: (projectId: string) => void;
  upsertCharacter: (character: Character) => void;
  deleteCharacter: (characterId: string) => void;
  upsertScript: (script: Script) => void;
  deleteScript: (scriptId: string) => void;
  upsertScene: (scene: Scene) => void;
  deleteScene: (sceneId: string) => void;
  upsertVisual: (visual: Visual) => void;
  deleteVisual: (visualId: string) => void;
  upsertQaSession: (qaSession: QaSession) => void;
  deleteQaSession: (qaSessionId: string) => void;
  upsertQaMessage: (qaMessage: QaMessage) => void;
  deleteQaMessage: (qaMessageId: string) => void;
  upsertAsset: (asset: Asset) => void;
  deleteAsset: (assetId: string) => void;
}

interface AppStateContextValue {
  state: AppState;
  actions: AppStateActions;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({children}: {children: ReactNode}) {
  const [state, dispatch] = useReducer(appReducer, undefined, loadAppState);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const actions: AppStateActions = {
    setCurrentView(view) {
      dispatch({type: 'SET_CURRENT_VIEW', view});
    },
    setCurrentProject(projectId) {
      dispatch({type: 'SET_CURRENT_PROJECT', projectId});
    },
    setGlobalSearch(value) {
      dispatch({type: 'SET_GLOBAL_SEARCH', value});
    },
    upsertProject(project) {
      dispatch({type: 'UPSERT_PROJECT', project});
    },
    deleteProject(projectId) {
      dispatch({type: 'DELETE_PROJECT', projectId});
    },
    upsertCharacter(character) {
      dispatch({type: 'UPSERT_CHARACTER', character});
    },
    deleteCharacter(characterId) {
      dispatch({type: 'DELETE_CHARACTER', characterId});
    },
    upsertScript(script) {
      dispatch({type: 'UPSERT_SCRIPT', script});
    },
    deleteScript(scriptId) {
      dispatch({type: 'DELETE_SCRIPT', scriptId});
    },
    upsertScene(scene) {
      dispatch({type: 'UPSERT_SCENE', scene});
    },
    deleteScene(sceneId) {
      dispatch({type: 'DELETE_SCENE', sceneId});
    },
    upsertVisual(visual) {
      dispatch({type: 'UPSERT_VISUAL', visual});
    },
    deleteVisual(visualId) {
      dispatch({type: 'DELETE_VISUAL', visualId});
    },
    upsertQaSession(qaSession) {
      dispatch({type: 'UPSERT_QA_SESSION', qaSession});
    },
    deleteQaSession(qaSessionId) {
      dispatch({type: 'DELETE_QA_SESSION', qaSessionId});
    },
    upsertQaMessage(qaMessage) {
      dispatch({type: 'UPSERT_QA_MESSAGE', qaMessage});
    },
    deleteQaMessage(qaMessageId) {
      dispatch({type: 'DELETE_QA_MESSAGE', qaMessageId});
    },
    upsertAsset(asset) {
      dispatch({type: 'UPSERT_ASSET', asset});
    },
    deleteAsset(assetId) {
      dispatch({type: 'DELETE_ASSET', assetId});
    },
  };

  return <AppStateContext.Provider value={{state, actions}}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);

  if (!context) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }

  return context;
}
