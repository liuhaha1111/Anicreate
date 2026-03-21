export type ViewId = 'dashboard' | 'projects' | 'characters' | 'scripts' | 'visuals' | 'qa' | 'assets';

export type AssetType = 'image' | 'audio' | 'video' | 'model' | 'document';
export type QaMessageRole = 'user' | 'assistant';

export interface Project {
  id: string;
  name: string;
  type: string;
  status: string;
  progress: number;
  role: string;
  summary: string;
  coverImage: string;
  tags: string[];
  teamSize: number;
  lastUpdated: string;
  characterIds: string[];
  scriptIds: string[];
  visualIds: string[];
  assetIds: string[];
  qaSessionIds: string[];
}

export interface Character {
  id: string;
  projectId: string;
  name: string;
  role: string;
  status: string;
  tags: string[];
  description: string;
  styleNotes: string;
  image: string;
  versionCount: number;
  updatedAt: string;
}

export interface Script {
  id: string;
  projectId: string;
  title: string;
  status: string;
  summary: string;
  sceneIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Scene {
  id: string;
  projectId: string;
  scriptId: string;
  title: string;
  order: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Visual {
  id: string;
  projectId: string;
  prompt: string;
  negativePrompt: string;
  imageUrl: string;
  model: string;
  aspectRatio: string;
  seed: number;
  assetId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QaSession {
  id: string;
  projectId: string;
  title: string;
  messageIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface QaMessage {
  id: string;
  projectId: string;
  sessionId: string;
  role: QaMessageRole;
  content: string;
  createdAt: string;
}

export interface Asset {
  id: string;
  projectId: string;
  title: string;
  type: AssetType;
  source: 'upload' | 'visual';
  url: string;
  tags: string[];
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  schemaVersion: number;
  ui: {
    currentView: ViewId;
    currentProjectId: string | null;
    globalSearch: string;
  };
  entities: {
    projects: Record<string, Project>;
    characters: Record<string, Character>;
    scripts: Record<string, Script>;
    scenes: Record<string, Scene>;
    visuals: Record<string, Visual>;
    qaSessions: Record<string, QaSession>;
    qaMessages: Record<string, QaMessage>;
    assets: Record<string, Asset>;
  };
}
