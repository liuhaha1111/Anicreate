import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {beforeEach, describe, expect, it} from 'vitest';
import App from '@/App';
import {APP_STATE_SCHEMA_VERSION, APP_STATE_STORAGE_KEY, DEFAULT_APP_STATE} from '@/data/mockAppState';
import {useAppState, AppStateProvider} from '@/state/AppStateContext';
import CharactersView from './CharactersView';

function seedMultiProjectCharacterState() {
  localStorage.setItem(
    APP_STATE_STORAGE_KEY,
    JSON.stringify({
      schemaVersion: APP_STATE_SCHEMA_VERSION,
      ui: {
        currentView: 'characters',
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
            lastUpdated: '2026-03-19T12:00:00.000Z',
            characterIds: ['character-lyra'],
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
          'character-lyra': {
            id: 'character-lyra',
            projectId: 'project-cloud-city',
            name: 'Lyra',
            role: 'Lead',
            status: 'In Review',
            tags: ['merchant'],
            description: 'Sky trader navigating political tension.',
            styleNotes: 'Layered fabrics, bright accents.',
            image: 'https://picsum.photos/seed/lyra/400/600',
            versionCount: 2,
            updatedAt: '2026-03-19T11:00:00.000Z',
          },
        },
      },
    }),
  );
}

function ProjectSwitchHarness() {
  const {actions} = useAppState();

  return (
    <button onClick={() => actions.setCurrentProject('project-cloud-city')} type="button">
      switch-project
    </button>
  );
}

describe('character management', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a character and updates the selected project stats', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', {name: /characters/i}));
    await user.click(screen.getByRole('button', {name: /new character/i}));
    await user.type(screen.getByLabelText(/character name/i), 'Aelin');
    await user.click(screen.getByRole('button', {name: /save character/i}));
    await user.click(screen.getByRole('button', {name: /projects/i}));

    expect(screen.getByText(/1 character/i)).toBeInTheDocument();
  });

  it('follows the current project and removes the cross-project portfolio tab', async () => {
    const user = userEvent.setup();

    seedMultiProjectCharacterState();

    render(
      <AppStateProvider>
        <ProjectSwitchHarness />
        <CharactersView />
      </AppStateProvider>,
    );

    expect(screen.queryByRole('button', {name: /portfolio/i})).not.toBeInTheDocument();
    expect(screen.getByRole('heading', {name: 'Aelin'})).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name: 'Lyra'})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: 'switch-project'}));

    expect(screen.getByRole('heading', {name: 'Lyra'})).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name: 'Aelin'})).not.toBeInTheDocument();
  });
});
