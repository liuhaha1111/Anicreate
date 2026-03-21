import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import App from '@/App';
import {APP_STATE_SCHEMA_VERSION, APP_STATE_STORAGE_KEY, DEFAULT_APP_STATE} from '@/data/mockAppState';
import {AppStateProvider} from '@/state/AppStateContext';

function renderApp() {
  return render(
    <AppStateProvider>
      <App />
    </AppStateProvider>,
  );
}

function seedProjectDetailsState() {
  localStorage.setItem(
    APP_STATE_STORAGE_KEY,
    JSON.stringify({
      schemaVersion: APP_STATE_SCHEMA_VERSION,
      ui: {
        currentView: 'dashboard',
        currentProjectId: 'project-star-harbor',
        globalSearch: '',
      },
      entities: {
        ...DEFAULT_APP_STATE.entities,
        projects: {
          'project-star-harbor': {
            ...DEFAULT_APP_STATE.entities.projects['project-star-harbor'],
            characterIds: [],
            scriptIds: [],
            visualIds: [],
            assetIds: [],
            qaSessionIds: [],
          },
          'project-cloud-city': {
            id: 'project-cloud-city',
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
        characters: {
          'character-aelin': {
            id: 'character-aelin',
            projectId: 'project-star-harbor',
            name: 'Aelin',
            role: 'Lead',
            status: 'Approved',
            tags: ['pilot'],
            description: 'Mechanic and reluctant pilot.',
            styleNotes: 'Practical suit, oil-stained gloves.',
            image: 'https://picsum.photos/seed/aelin/400/600',
            versionCount: 1,
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
        },
        scripts: {
          'script-episode-1': {
            id: 'script-episode-1',
            projectId: 'project-star-harbor',
            title: 'Episode 1',
            status: 'Draft',
            summary: 'Opening episode draft',
            sceneIds: ['scene-workshop'],
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
        },
        scenes: {
          'scene-workshop': {
            id: 'scene-workshop',
            projectId: 'project-star-harbor',
            scriptId: 'script-episode-1',
            title: 'Workshop',
            order: 1,
            content: 'Aelin repairs a damaged mech arm.',
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
        },
        visuals: {
          'visual-workshop': {
            id: 'visual-workshop',
            projectId: 'project-star-harbor',
            prompt: 'Workshop interior with sparks',
            negativePrompt: '',
            imageUrl: 'https://picsum.photos/seed/workshop/800/450',
            model: 'AuraVision V3',
            aspectRatio: '16:9',
            seed: 42,
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
            assetId: 'asset-workshop-board',
          },
        },
        qaSessions: {
          'qa-star-harbor': {
            id: 'qa-star-harbor',
            projectId: 'project-star-harbor',
            title: 'Production Notes',
            messageIds: ['message-1'],
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
        },
        qaMessages: {
          'message-1': {
            id: 'message-1',
            projectId: 'project-star-harbor',
            sessionId: 'qa-star-harbor',
            role: 'user',
            content: 'Summarize the episode tone.',
            createdAt: '2026-03-19T10:00:00.000Z',
          },
        },
        assets: {
          'asset-workshop-board': {
            id: 'asset-workshop-board',
            projectId: 'project-star-harbor',
            title: 'Workshop Board',
            type: 'image',
            source: 'upload',
            url: 'https://picsum.photos/seed/board/400/300',
            tags: ['board', 'reference'],
            isStarred: false,
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
        },
      },
    }),
  );
}

describe('project management', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('creates a project and surfaces it on the dashboard', async () => {
    const user = userEvent.setup();

    renderApp();

    await user.click(screen.getByRole('button', {name: /projects/i}));
    await user.click(screen.getByRole('button', {name: /new project/i}));
    await user.type(screen.getByLabelText(/project name/i), 'Cloud City');
    await user.click(screen.getByRole('button', {name: /save project/i}));
    await user.click(screen.getByRole('button', {name: /dashboard/i}));

    expect(screen.getAllByText('Cloud City').length).toBeGreaterThan(0);
  });

  it('shows live state statistics in the details drawer and deletes a project from there', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    seedProjectDetailsState();
    renderApp();

    await user.click(screen.getByRole('button', {name: /projects/i}));
    await user.click(screen.getByRole('button', {name: /inspect star harbor chronicle/i}));

    const drawer = screen.getByRole('dialog', {name: /project details/i});
    expect(within(drawer).getByText('1 character')).toBeInTheDocument();
    expect(within(drawer).getByText('1 script')).toBeInTheDocument();
    expect(within(drawer).getByText('1 visual')).toBeInTheDocument();
    expect(within(drawer).getByText('1 asset')).toBeInTheDocument();
    expect(within(drawer).getByText('1 qa session')).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', {name: /delete project/i}));

    expect(confirmSpy).toHaveBeenCalled();
    expect(screen.queryByRole('heading', {name: 'Star Harbor Chronicle'})).not.toBeInTheDocument();
    expect(screen.getByRole('heading', {name: 'Cloud City'})).toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /dashboard/i}));
    const currentFocus = screen.getByText(/current focus/i).closest('div');
    if (!currentFocus) {
      throw new Error('Current focus card not found.');
    }

    expect(within(currentFocus).getByText('Cloud City')).toBeInTheDocument();
  });
});

