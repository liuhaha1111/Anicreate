export interface ProjectContextProject {
  id: string;
  name: string;
  type: string;
  status: string;
  summary: string;
  tags: string[];
}

export interface ProjectContextCharacter {
  id: string;
  projectId: string;
  name: string;
  role: string;
  status: string;
  tags: string[];
  description: string;
  styleNotes: string;
}

export interface ProjectContextScript {
  id: string;
  projectId: string;
  title: string;
  status: string;
  summary: string;
  sceneIds: string[];
}

export interface ProjectContextScene {
  id: string;
  projectId: string;
  scriptId: string;
  title: string;
  order: number;
  content: string;
}

export interface ProjectContextVisual {
  id: string;
  projectId: string;
  prompt: string;
  negativePrompt: string;
  imageUrl: string;
  model: string;
  aspectRatio: string;
  assetId: string | null;
}

export interface ProjectContextAsset {
  id: string;
  projectId: string;
  title: string;
  type: string;
  source: string;
  url: string;
  tags: string[];
  isStarred: boolean;
}

export interface BuildEntitySnapshotsInput {
  projectId: string;
  project: ProjectContextProject;
  characters: ProjectContextCharacter[];
  scripts: ProjectContextScript[];
  scenes: ProjectContextScene[];
  visuals: ProjectContextVisual[];
  assets: ProjectContextAsset[];
}

export interface EntitySnapshotRecord {
  id: string;
  projectId: string;
  entityType: 'project' | 'character' | 'script' | 'scene' | 'visual' | 'asset';
  entityId: string;
  title: string;
  content: string;
  metadata: Record<string, unknown>;
}

function snapshotId(projectId: string, entityType: EntitySnapshotRecord['entityType'], entityId: string) {
  return `${projectId}:${entityType}:${entityId}`;
}

export function buildEntitySnapshots(input: BuildEntitySnapshotsInput): EntitySnapshotRecord[] {
  const {projectId} = input;

  return [
    {
      id: snapshotId(projectId, 'project', input.project.id),
      projectId,
      entityType: 'project',
      entityId: input.project.id,
      title: input.project.name,
      content: `Project ${input.project.name}\nType: ${input.project.type}\nStatus: ${input.project.status}\nSummary: ${input.project.summary}\nTags: ${input.project.tags.join(', ')}`,
      metadata: {
        tags: input.project.tags,
        status: input.project.status,
        type: input.project.type,
      },
    },
    ...input.characters.map((character) => ({
      id: snapshotId(projectId, 'character', character.id),
      projectId,
      entityType: 'character' as const,
      entityId: character.id,
      title: character.name,
      content: `Character ${character.name}\nRole: ${character.role}\nStatus: ${character.status}\nDescription: ${character.description}\nStyle Notes: ${character.styleNotes}\nTags: ${character.tags.join(', ')}`,
      metadata: {
        role: character.role,
        status: character.status,
        tags: character.tags,
      },
    })),
    ...input.scripts.map((script) => ({
      id: snapshotId(projectId, 'script', script.id),
      projectId,
      entityType: 'script' as const,
      entityId: script.id,
      title: script.title,
      content: `Script ${script.title}\nStatus: ${script.status}\nSummary: ${script.summary}\nScene Count: ${script.sceneIds.length}`,
      metadata: {
        sceneIds: script.sceneIds,
        status: script.status,
      },
    })),
    ...input.scenes.map((scene) => ({
      id: snapshotId(projectId, 'scene', scene.id),
      projectId,
      entityType: 'scene' as const,
      entityId: scene.id,
      title: `Scene ${scene.order}: ${scene.title}`,
      content: `Scene ${scene.title}\nScript: ${scene.scriptId}\nOrder: ${scene.order}\nContent: ${scene.content}`,
      metadata: {
        order: scene.order,
        scriptId: scene.scriptId,
      },
    })),
    ...input.visuals.map((visual) => ({
      id: snapshotId(projectId, 'visual', visual.id),
      projectId,
      entityType: 'visual' as const,
      entityId: visual.id,
      title: `Visual ${visual.id}`,
      content: `Visual Prompt: ${visual.prompt}\nNegative Prompt: ${visual.negativePrompt}\nModel: ${visual.model}\nAspect Ratio: ${visual.aspectRatio}\nAsset: ${visual.assetId ?? 'none'}`,
      metadata: {
        assetId: visual.assetId,
        aspectRatio: visual.aspectRatio,
        model: visual.model,
      },
    })),
    ...input.assets.map((asset) => ({
      id: snapshotId(projectId, 'asset', asset.id),
      projectId,
      entityType: 'asset' as const,
      entityId: asset.id,
      title: asset.title,
      content: `Asset ${asset.title}\nType: ${asset.type}\nSource: ${asset.source}\nURL: ${asset.url}\nTags: ${asset.tags.join(', ')}\nStarred: ${asset.isStarred ? 'yes' : 'no'}`,
      metadata: {
        isStarred: asset.isStarred,
        source: asset.source,
        tags: asset.tags,
        type: asset.type,
      },
    })),
  ];
}
