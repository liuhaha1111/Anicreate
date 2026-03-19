import {describe, expect, it} from 'vitest';
import {buildEntitySnapshots} from './buildEntitySnapshots.js';

describe('buildEntitySnapshots', () => {
  it('normalizes project context into stable searchable entity snapshots', () => {
    const snapshots = buildEntitySnapshots({
      projectId: 'project-star-harbor',
      project: {
        id: 'project-star-harbor',
        name: 'Star Harbor Chronicle',
        type: '3D Sci-Fi',
        status: 'In Production',
        summary: 'A drifting war machine returns to the harbor.',
        tags: ['mecha', 'space'],
      },
      characters: [
        {
          id: 'char-aelin',
          projectId: 'project-star-harbor',
          name: 'Aelin',
          role: 'Lead Mechanic',
          status: 'Final',
          tags: ['pilot', 'inventor'],
          description: 'Keeps the crew alive with improvised repairs.',
          styleNotes: 'Oil-stained jacket and luminous visor.',
        },
      ],
      scripts: [
        {
          id: 'script-ep1',
          projectId: 'project-star-harbor',
          title: 'Episode 1',
          status: 'Draft',
          summary: 'Aelin discovers the dormant machine.',
          sceneIds: ['scene-dock'],
        },
      ],
      scenes: [
        {
          id: 'scene-dock',
          projectId: 'project-star-harbor',
          scriptId: 'script-ep1',
          title: 'Dock At Dawn',
          order: 1,
          content: 'Fog rolls over the harbor while alarms pulse under the hull.',
        },
      ],
      visuals: [
        {
          id: 'visual-dock',
          projectId: 'project-star-harbor',
          prompt: 'cinematic dock at sunrise with towering mech silhouette',
          negativePrompt: 'low detail, blurry',
          imageUrl: 'https://example.com/dock.jpg',
          model: 'gpt-image-1',
          aspectRatio: '16:9',
          assetId: 'asset-board-1',
        },
      ],
      assets: [
        {
          id: 'asset-board-1',
          projectId: 'project-star-harbor',
          title: 'Dock Moodboard',
          type: 'image',
          source: 'upload',
          url: 'https://example.com/moodboard.png',
          tags: ['moodboard', 'lighting'],
          isStarred: true,
        },
      ],
    });

    expect(snapshots).toEqual([
      {
        id: 'project-star-harbor:project:project-star-harbor',
        projectId: 'project-star-harbor',
        entityType: 'project',
        entityId: 'project-star-harbor',
        title: 'Star Harbor Chronicle',
        content: 'Project Star Harbor Chronicle\nType: 3D Sci-Fi\nStatus: In Production\nSummary: A drifting war machine returns to the harbor.\nTags: mecha, space',
        metadata: {
          tags: ['mecha', 'space'],
          status: 'In Production',
          type: '3D Sci-Fi',
        },
      },
      {
        id: 'project-star-harbor:character:char-aelin',
        projectId: 'project-star-harbor',
        entityType: 'character',
        entityId: 'char-aelin',
        title: 'Aelin',
        content: 'Character Aelin\nRole: Lead Mechanic\nStatus: Final\nDescription: Keeps the crew alive with improvised repairs.\nStyle Notes: Oil-stained jacket and luminous visor.\nTags: pilot, inventor',
        metadata: {
          role: 'Lead Mechanic',
          status: 'Final',
          tags: ['pilot', 'inventor'],
        },
      },
      {
        id: 'project-star-harbor:script:script-ep1',
        projectId: 'project-star-harbor',
        entityType: 'script',
        entityId: 'script-ep1',
        title: 'Episode 1',
        content: 'Script Episode 1\nStatus: Draft\nSummary: Aelin discovers the dormant machine.\nScene Count: 1',
        metadata: {
          sceneIds: ['scene-dock'],
          status: 'Draft',
        },
      },
      {
        id: 'project-star-harbor:scene:scene-dock',
        projectId: 'project-star-harbor',
        entityType: 'scene',
        entityId: 'scene-dock',
        title: 'Scene 1: Dock At Dawn',
        content: 'Scene Dock At Dawn\nScript: script-ep1\nOrder: 1\nContent: Fog rolls over the harbor while alarms pulse under the hull.',
        metadata: {
          order: 1,
          scriptId: 'script-ep1',
        },
      },
      {
        id: 'project-star-harbor:visual:visual-dock',
        projectId: 'project-star-harbor',
        entityType: 'visual',
        entityId: 'visual-dock',
        title: 'Visual visual-dock',
        content: 'Visual Prompt: cinematic dock at sunrise with towering mech silhouette\nNegative Prompt: low detail, blurry\nModel: gpt-image-1\nAspect Ratio: 16:9\nAsset: asset-board-1',
        metadata: {
          assetId: 'asset-board-1',
          aspectRatio: '16:9',
          model: 'gpt-image-1',
        },
      },
      {
        id: 'project-star-harbor:asset:asset-board-1',
        projectId: 'project-star-harbor',
        entityType: 'asset',
        entityId: 'asset-board-1',
        title: 'Dock Moodboard',
        content: 'Asset Dock Moodboard\nType: image\nSource: upload\nURL: https://example.com/moodboard.png\nTags: moodboard, lighting\nStarred: yes',
        metadata: {
          isStarred: true,
          source: 'upload',
          tags: ['moodboard', 'lighting'],
          type: 'image',
        },
      },
    ]);
  });
});
