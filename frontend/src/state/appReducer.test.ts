import {describe, expect, it} from 'vitest';
import {DEFAULT_APP_STATE} from '@/data/mockAppState';
import {appReducer} from '@/state/appReducer';

const projectId = 'project-star-harbor';
const secondProjectId = 'project-cloud-city';
const timestamp = '2026-03-19T10:00:00.000Z';

const script = {
  id: 'script-episode-1',
  projectId,
  title: 'Episode 1',
  status: 'Draft',
  summary: 'Opening episode draft',
  sceneIds: [],
  createdAt: timestamp,
  updatedAt: timestamp,
};

const scene = {
  id: 'scene-workshop',
  projectId,
  scriptId: script.id,
  title: 'Workshop',
  order: 1,
  content: 'Aelin repairs a damaged mech arm.',
  createdAt: timestamp,
  updatedAt: timestamp,
};

const visual = {
  id: 'visual-workshop',
  projectId,
  prompt: 'Workshop interior with sparks',
  negativePrompt: '',
  imageUrl: 'https://picsum.photos/seed/workshop/800/450',
  model: 'AuraVision V3',
  aspectRatio: '16:9',
  seed: 42,
  createdAt: timestamp,
  updatedAt: timestamp,
  assetId: null,
};

const qaSession = {
  id: 'qa-star-harbor',
  projectId,
  title: 'Production Notes',
  messageIds: [],
  createdAt: timestamp,
  updatedAt: timestamp,
};

const qaMessage = {
  id: 'message-1',
  projectId,
  sessionId: qaSession.id,
  role: 'user' as const,
  content: 'Summarize the episode tone.',
  createdAt: timestamp,
};

const asset = {
  id: 'asset-workshop-board',
  projectId,
  title: 'Workshop Board',
  type: 'image' as const,
  source: 'upload' as const,
  url: 'https://picsum.photos/seed/board/400/300',
  tags: ['board', 'reference'],
  isStarred: false,
  createdAt: timestamp,
  updatedAt: timestamp,
};

const character = {
  id: 'character-aelin',
  projectId,
  name: 'Aelin',
  role: 'Lead',
  status: 'Approved',
  tags: ['pilot'],
  description: 'Mechanic and reluctant pilot.',
  styleNotes: 'Practical suit, oil-stained gloves.',
  image: 'https://picsum.photos/seed/aelin/400/600',
  versionCount: 1,
  updatedAt: timestamp,
};

const secondProjectCharacter = {
  id: 'character-lyra',
  projectId: secondProjectId,
  name: 'Lyra',
  role: 'Lead',
  status: 'In Review',
  tags: ['merchant'],
  description: 'Sky trader navigating political tension.',
  styleNotes: 'Layered fabrics, bright accents.',
  image: 'https://picsum.photos/seed/lyra/400/600',
  versionCount: 2,
  updatedAt: '2026-03-19T11:00:00.000Z',
};

function withSecondProject() {
  return {
    ...DEFAULT_APP_STATE,
    entities: {
      ...DEFAULT_APP_STATE.entities,
      projects: {
        ...DEFAULT_APP_STATE.entities.projects,
        [secondProjectId]: {
          id: secondProjectId,
          name: 'Cloud City',
          type: '2D Fantasy',
          status: 'Planning',
          progress: 22,
          role: 'Director',
          summary: 'A sky market survives on unstable alliances.',
          coverImage: 'https://picsum.photos/seed/cloud-city/400/225',
          tags: ['fantasy', 'sky', 'market'],
          teamSize: 3,
          lastUpdated: '2026-03-19T12:00:00.000Z',
          characterIds: [],
          scriptIds: [],
          visualIds: [],
          assetIds: [],
          qaSessionIds: [],
        },
      },
    },
  };
}

describe('appReducer shared entity skeleton', () => {
  it('upserts the new entity types and links them to the active project', () => {
    const withScript = appReducer(DEFAULT_APP_STATE, {type: 'UPSERT_SCRIPT', script} as never);
    const withScene = appReducer(withScript, {type: 'UPSERT_SCENE', scene} as never);
    const withVisual = appReducer(withScene, {type: 'UPSERT_VISUAL', visual} as never);
    const withQaSession = appReducer(withVisual, {type: 'UPSERT_QA_SESSION', qaSession} as never);
    const withQaMessage = appReducer(withQaSession, {type: 'UPSERT_QA_MESSAGE', qaMessage} as never);
    const withAsset = appReducer(withQaMessage, {type: 'UPSERT_ASSET', asset} as never);

    expect(withAsset.entities.scripts[script.id]).toMatchObject({...script, sceneIds: [scene.id]});
    expect(withAsset.entities.scenes[scene.id]).toEqual(scene);
    expect(withAsset.entities.visuals[visual.id]).toEqual(visual);
    expect(withAsset.entities.qaSessions[qaSession.id]).toMatchObject({...qaSession, messageIds: [qaMessage.id]});
    expect(withAsset.entities.qaMessages[qaMessage.id]).toEqual(qaMessage);
    expect(withAsset.entities.assets[asset.id]).toEqual(asset);
    expect(withAsset.entities.projects[projectId].scriptIds).toContain(script.id);
    expect(withAsset.entities.projects[projectId].visualIds).toContain(visual.id);
    expect(withAsset.entities.projects[projectId].qaSessionIds).toContain(qaSession.id);
    expect(withAsset.entities.projects[projectId].assetIds).toContain(asset.id);
  });

  it('deletes the new entity types and removes their project links', () => {
    const seededState = [
      {type: 'UPSERT_SCRIPT', script},
      {type: 'UPSERT_SCENE', scene},
      {type: 'UPSERT_VISUAL', visual},
      {type: 'UPSERT_QA_SESSION', qaSession},
      {type: 'UPSERT_QA_MESSAGE', qaMessage},
      {type: 'UPSERT_ASSET', asset},
    ].reduce((state, action) => appReducer(state, action as never), DEFAULT_APP_STATE);

    const withoutScene = appReducer(seededState, {type: 'DELETE_SCENE', sceneId: scene.id} as never);
    const withoutScript = appReducer(withoutScene, {type: 'DELETE_SCRIPT', scriptId: script.id} as never);
    const withoutVisual = appReducer(withoutScript, {type: 'DELETE_VISUAL', visualId: visual.id} as never);
    const withoutMessage = appReducer(withoutVisual, {type: 'DELETE_QA_MESSAGE', qaMessageId: qaMessage.id} as never);
    const withoutSession = appReducer(withoutMessage, {type: 'DELETE_QA_SESSION', qaSessionId: qaSession.id} as never);
    const withoutAsset = appReducer(withoutSession, {type: 'DELETE_ASSET', assetId: asset.id} as never);

    expect(withoutAsset.entities.scenes[scene.id]).toBeUndefined();
    expect(withoutAsset.entities.scripts[script.id]).toBeUndefined();
    expect(withoutAsset.entities.visuals[visual.id]).toBeUndefined();
    expect(withoutAsset.entities.qaMessages[qaMessage.id]).toBeUndefined();
    expect(withoutAsset.entities.qaSessions[qaSession.id]).toBeUndefined();
    expect(withoutAsset.entities.assets[asset.id]).toBeUndefined();
    expect(withoutAsset.entities.projects[projectId].scriptIds).not.toContain(script.id);
    expect(withoutAsset.entities.projects[projectId].visualIds).not.toContain(visual.id);
    expect(withoutAsset.entities.projects[projectId].qaSessionIds).not.toContain(qaSession.id);
    expect(withoutAsset.entities.projects[projectId].assetIds).not.toContain(asset.id);
  });

  it('deletes a project with all linked entities and falls back to another project', () => {
    const seededState = [
      {type: 'UPSERT_CHARACTER', character},
      {type: 'UPSERT_SCRIPT', script},
      {type: 'UPSERT_SCENE', scene},
      {type: 'UPSERT_VISUAL', visual},
      {type: 'UPSERT_QA_SESSION', qaSession},
      {type: 'UPSERT_QA_MESSAGE', qaMessage},
      {type: 'UPSERT_ASSET', asset},
      {type: 'UPSERT_CHARACTER', character: secondProjectCharacter},
    ].reduce((state, action) => appReducer(state, action as never), withSecondProject());

    const deletedState = appReducer(seededState, {type: 'DELETE_PROJECT', projectId} as never);

    expect(deletedState.entities.projects[projectId]).toBeUndefined();
    expect(deletedState.entities.characters[character.id]).toBeUndefined();
    expect(deletedState.entities.scripts[script.id]).toBeUndefined();
    expect(deletedState.entities.scenes[scene.id]).toBeUndefined();
    expect(deletedState.entities.visuals[visual.id]).toBeUndefined();
    expect(deletedState.entities.qaSessions[qaSession.id]).toBeUndefined();
    expect(deletedState.entities.qaMessages[qaMessage.id]).toBeUndefined();
    expect(deletedState.entities.assets[asset.id]).toBeUndefined();
    expect(deletedState.entities.projects[secondProjectId]).toBeDefined();
    expect(deletedState.entities.characters[secondProjectCharacter.id]).toEqual(secondProjectCharacter);
    expect(deletedState.ui.currentProjectId).toBe(secondProjectId);
  });

  it('clears the active project when deleting the last remaining project', () => {
    const deletedState = appReducer(DEFAULT_APP_STATE, {type: 'DELETE_PROJECT', projectId} as never);

    expect(deletedState.entities.projects[projectId]).toBeUndefined();
    expect(deletedState.ui.currentProjectId).toBeNull();
  });
});
