import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {beforeEach, describe, expect, it} from 'vitest';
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

async function openVisuals(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', {name: /visuals/i}));
}

function readStoredState() {
  const raw = localStorage.getItem(APP_STATE_STORAGE_KEY);

  if (!raw) {
    throw new Error('Expected app state to be saved to localStorage.');
  }

  return JSON.parse(raw);
}

function seedMultiProjectState() {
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
          ...DEFAULT_APP_STATE.entities.projects,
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
            lastUpdated: '2026-03-19T09:00:00.000Z',
            characterIds: [],
            scriptIds: [],
            visualIds: ['visual-cloud-city'],
            assetIds: [],
            qaSessionIds: [],
          },
        },
        visuals: {
          'visual-star-harbor': {
            id: 'visual-star-harbor',
            projectId: 'project-star-harbor',
            prompt: 'Star Harbor dock at sunrise',
            negativePrompt: 'low detail',
            imageUrl: 'https://picsum.photos/seed/star-harbor-dock/1280/720',
            model: 'AuraVision V3',
            aspectRatio: '16:9',
            seed: 101,
            assetId: null,
            createdAt: '2026-03-19T08:00:00.000Z',
            updatedAt: '2026-03-19T08:00:00.000Z',
          },
          'visual-cloud-city': {
            id: 'visual-cloud-city',
            projectId: 'project-cloud-city',
            prompt: 'Cloud City market towers',
            negativePrompt: 'dark lighting',
            imageUrl: 'https://picsum.photos/seed/cloud-city-market/1280/720',
            model: 'AuraVision V2',
            aspectRatio: '1:1',
            seed: 202,
            assetId: null,
            createdAt: '2026-03-19T09:00:00.000Z',
            updatedAt: '2026-03-19T09:00:00.000Z',
          },
        },
      },
    }),
  );
}

describe('visual generation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a visual record for the current project when generation completes', async () => {
    const user = userEvent.setup();

    renderApp();

    await openVisuals(user);
    await user.type(screen.getByLabelText(/^prompt$/i), 'Neon harbor launch bay');
    await user.type(screen.getByLabelText(/negative prompt/i), 'foggy, blurry');
    await user.selectOptions(screen.getByLabelText(/aspect ratio/i), '16:9');
    await user.selectOptions(screen.getByLabelText(/model/i), 'AuraVision V3');
    await user.click(screen.getByRole('button', {name: /generate visual/i}));

    await waitFor(() => {
      const storedState = readStoredState();
      const visuals = Object.values(storedState.entities.visuals) as Array<{prompt: string; projectId: string; model: string; aspectRatio: string}>;

      expect(visuals).toHaveLength(1);
      expect(visuals[0]).toMatchObject({
        prompt: 'Neon harbor launch bay',
        projectId: 'project-star-harbor',
        model: 'AuraVision V3',
        aspectRatio: '16:9',
      });
    });
  });

  it('shows newly generated visuals in the history list', async () => {
    const user = userEvent.setup();

    renderApp();

    await openVisuals(user);
    await user.type(screen.getByLabelText(/^prompt$/i), 'Crystal canyon matte painting');
    await user.click(screen.getByRole('button', {name: /generate visual/i}));

    const history = screen.getByRole('region', {name: /visual history/i});
    expect(within(history).getByRole('button', {name: /open visual crystal canyon matte painting/i})).toBeInTheDocument();
    expect(screen.getByRole('img', {name: /generated visual for crystal canyon matte painting/i})).toBeInTheDocument();
  });

  it('filters visual history by the current project', async () => {
    const user = userEvent.setup();

    seedMultiProjectState();
    renderApp();

    await openVisuals(user);

    const initialHistory = screen.getByRole('region', {name: /visual history/i});
    expect(within(initialHistory).getByRole('button', {name: /open visual star harbor dock at sunrise/i})).toBeInTheDocument();
    expect(within(initialHistory).queryByRole('button', {name: /open visual cloud city market towers/i})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /projects/i}));
    const cloudCityCard = screen.getByRole('heading', {name: 'Cloud City'}).closest('article');
    if (!cloudCityCard) {
      throw new Error('Cloud City project card not found.');
    }

    await user.click(within(cloudCityCard).getByRole('button', {name: /open project/i}));
    await openVisuals(user);

    const switchedHistory = screen.getByRole('region', {name: /visual history/i});
    expect(within(switchedHistory).getByRole('button', {name: /open visual cloud city market towers/i})).toBeInTheDocument();
    expect(within(switchedHistory).queryByRole('button', {name: /open visual star harbor dock at sunrise/i})).not.toBeInTheDocument();
  });
});
