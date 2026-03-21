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

async function openAssets(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', {name: /^assets$/i}));
}

async function openVisuals(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', {name: /^visuals$/i}));
}

function readStoredState() {
  const raw = localStorage.getItem(APP_STATE_STORAGE_KEY);

  if (!raw) {
    throw new Error('Expected app state to be saved to localStorage.');
  }

  return JSON.parse(raw);
}

function seedAssetState() {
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
          'project-star-harbor': {
            ...DEFAULT_APP_STATE.entities.projects['project-star-harbor'],
            assetIds: ['asset-dock-blueprint', 'asset-engine-hum'],
          },
        },
        assets: {
          'asset-dock-blueprint': {
            id: 'asset-dock-blueprint',
            projectId: 'project-star-harbor',
            title: 'Dock Blueprint',
            type: 'document',
            source: 'upload',
            url: 'https://example.com/assets/dock-blueprint',
            tags: ['dock', 'reference'],
            isStarred: false,
            createdAt: '2026-03-19T08:00:00.000Z',
            updatedAt: '2026-03-19T08:00:00.000Z',
          },
          'asset-engine-hum': {
            id: 'asset-engine-hum',
            projectId: 'project-star-harbor',
            title: 'Engine Hum Loop',
            type: 'audio',
            source: 'upload',
            url: 'https://example.com/assets/engine-hum-loop',
            tags: ['sound', 'engine'],
            isStarred: true,
            createdAt: '2026-03-19T09:00:00.000Z',
            updatedAt: '2026-03-19T09:00:00.000Z',
          },
        },
      },
    }),
  );
}

describe('asset library', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a new asset record for the current project', async () => {
    const user = userEvent.setup();

    renderApp();

    await openAssets(user);
    await user.click(screen.getByRole('button', {name: /new asset/i}));

    const dialog = within(screen.getByRole('dialog', {name: /new asset/i}));
    await user.type(dialog.getByLabelText(/asset title/i), 'Dock Blueprint');
    await user.selectOptions(dialog.getByLabelText(/asset type/i), 'document');
    await user.type(dialog.getByLabelText(/asset tags/i), 'dock, reference');
    await user.click(dialog.getByRole('button', {name: /save asset/i}));

    expect(screen.getByRole('heading', {name: 'Dock Blueprint'})).toBeInTheDocument();

    await waitFor(() => {
      const storedState = readStoredState();
      const assets = Object.values(storedState.entities.assets) as Array<{title: string; projectId: string; type: string}>;

      expect(assets).toHaveLength(1);
      expect(assets[0]).toMatchObject({
        title: 'Dock Blueprint',
        projectId: 'project-star-harbor',
        type: 'document',
      });
    });
  });

  it('filters assets by search query', async () => {
    const user = userEvent.setup();

    seedAssetState();
    renderApp();

    await openAssets(user);
    await user.type(screen.getByLabelText(/asset search/i), 'dock');

    const results = screen.getByRole('region', {name: /asset results/i});
    expect(within(results).getByRole('heading', {name: 'Dock Blueprint'})).toBeInTheDocument();
    expect(within(results).queryByRole('heading', {name: 'Engine Hum Loop'})).not.toBeInTheDocument();
  });

  it('filters assets by category', async () => {
    const user = userEvent.setup();

    seedAssetState();
    renderApp();

    await openAssets(user);
    await user.click(screen.getByRole('button', {name: /filter audio/i}));

    const results = screen.getByRole('region', {name: /asset results/i});
    expect(within(results).getByRole('heading', {name: 'Engine Hum Loop'})).toBeInTheDocument();
    expect(within(results).queryByRole('heading', {name: 'Dock Blueprint'})).not.toBeInTheDocument();
  });

  it('updates the list after deleting an asset', async () => {
    const user = userEvent.setup();

    seedAssetState();
    renderApp();

    await openAssets(user);
    await user.click(screen.getByRole('button', {name: /delete asset dock blueprint/i}));

    const results = screen.getByRole('region', {name: /asset results/i});
    expect(within(results).queryByRole('heading', {name: 'Dock Blueprint'})).not.toBeInTheDocument();
    expect(within(results).getByRole('heading', {name: 'Engine Hum Loop'})).toBeInTheDocument();
  });

  it('saves a generated visual into assets', async () => {
    const user = userEvent.setup();

    renderApp();

    await openVisuals(user);
    await user.type(screen.getByLabelText(/^prompt$/i), 'Hangar hero frame');
    await user.click(screen.getByRole('button', {name: /generate visual/i}));
    await user.click(screen.getByRole('button', {name: /save to assets/i}));

    await openAssets(user);

    expect(screen.getByRole('heading', {name: 'Hangar hero frame'})).toBeInTheDocument();

    await waitFor(() => {
      const storedState = readStoredState();
      const assets = Object.values(storedState.entities.assets) as Array<{title: string; source: string; projectId: string}>;

      expect(assets[0]).toMatchObject({
        title: 'Hangar hero frame',
        source: 'visual',
        projectId: 'project-star-harbor',
      });
    });
  });
});
