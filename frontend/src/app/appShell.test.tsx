import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import App from '@/App';
import {AuthProvider, type AuthSession} from '@/auth/AuthProvider';
import {APP_STATE_SCHEMA_VERSION, APP_STATE_STORAGE_KEY, DEFAULT_APP_STATE} from '@/data/mockAppState';
import {AppStateProvider} from '@/state/AppStateContext';

function createSession(): AuthSession {
  return {
    access_token: 'token-member-a',
    user: {
      id: 'user-a',
      email: 'member@example.com',
    },
  };
}

function createJsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({'content-type': 'application/json'}),
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

function createAuthClient() {
  const unsubscribe = vi.fn();

  return {
    auth: {
      getSession: vi.fn().mockResolvedValue({data: {session: createSession()}, error: null}),
      onAuthStateChange: vi.fn(() => ({
        data: {
          subscription: {
            unsubscribe,
          },
        },
      })),
    },
  };
}

function createAppFetchMock() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input));

    if (url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
      return createJsonResponse([
        {
          id: 'qa-star-harbor-remote-1',
          projectId: 'project-star-harbor',
          title: 'Star Harbor Chronicle Session 1',
          createdAt: '2026-03-19T08:00:00.000Z',
          updatedAt: '2026-03-19T08:05:00.000Z',
        },
      ]);
    }

    if (url.pathname.endsWith('/api/projects/project-cloud-city/qa/sessions')) {
      return createJsonResponse([
        {
          id: 'qa-cloud-city-remote-1',
          projectId: 'project-cloud-city',
          title: 'Cloud City Session 1',
          createdAt: '2026-03-19T09:00:00.000Z',
          updatedAt: '2026-03-19T09:05:00.000Z',
        },
      ]);
    }

    if (url.pathname.includes('/qa/sessions/') && url.pathname.endsWith('/messages')) {
      return createJsonResponse([]);
    }

    if (url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
      return createJsonResponse([]);
    }

    if (url.pathname.endsWith('/api/projects/project-cloud-city/documents')) {
      return createJsonResponse([]);
    }

    return createJsonResponse({error: 'Unexpected route'}, 404);
  });
}

async function renderApp(fetchFn = createAppFetchMock()) {
  vi.stubGlobal('fetch', fetchFn);

  const view = render(
    <AuthProvider client={createAuthClient()}>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </AuthProvider>,
  );

  await screen.findByLabelText(/global search/i);

  return view;
}

function seedCrossModuleProjectState() {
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
            lastUpdated: '2026-03-19T12:00:00.000Z',
            characterIds: [],
            scriptIds: ['script-cloud-city'],
            visualIds: ['visual-cloud-city'],
            assetIds: ['asset-cloud-city-board'],
            qaSessionIds: ['qa-cloud-city-1'],
          },
        },
        scripts: {
          'script-star-harbor': {
            id: 'script-star-harbor',
            projectId: 'project-star-harbor',
            title: 'Star Harbor Episode 1',
            status: 'Draft',
            summary: 'Opening episode draft',
            sceneIds: [],
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
          'script-cloud-city': {
            id: 'script-cloud-city',
            projectId: 'project-cloud-city',
            title: 'Cloud City Pilot',
            status: 'Outline',
            summary: 'Pilot outline draft',
            sceneIds: [],
            createdAt: '2026-03-19T12:00:00.000Z',
            updatedAt: '2026-03-19T12:00:00.000Z',
          },
        },
        scenes: {},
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
            assetId: 'asset-cloud-city-board',
            createdAt: '2026-03-19T09:00:00.000Z',
            updatedAt: '2026-03-19T09:00:00.000Z',
          },
        },
        qaSessions: {
          'qa-star-harbor-1': {
            id: 'qa-star-harbor-1',
            projectId: 'project-star-harbor',
            title: 'Star Harbor Chronicle Session 1',
            messageIds: [],
            createdAt: '2026-03-19T08:00:00.000Z',
            updatedAt: '2026-03-19T08:00:00.000Z',
          },
          'qa-cloud-city-1': {
            id: 'qa-cloud-city-1',
            projectId: 'project-cloud-city',
            title: 'Cloud City Session 1',
            messageIds: [],
            createdAt: '2026-03-19T09:00:00.000Z',
            updatedAt: '2026-03-19T09:00:00.000Z',
          },
        },
        qaMessages: {},
        assets: {
          'asset-star-harbor-board': {
            id: 'asset-star-harbor-board',
            projectId: 'project-star-harbor',
            title: 'Star Harbor Board',
            type: 'image',
            source: 'upload',
            url: 'https://picsum.photos/seed/star-board/400/300',
            tags: ['board'],
            isStarred: false,
            createdAt: '2026-03-19T10:00:00.000Z',
            updatedAt: '2026-03-19T10:00:00.000Z',
          },
          'asset-cloud-city-board': {
            id: 'asset-cloud-city-board',
            projectId: 'project-cloud-city',
            title: 'Cloud City Board',
            type: 'image',
            source: 'upload',
            url: 'https://picsum.photos/seed/cloud-board/400/300',
            tags: ['board'],
            isStarred: false,
            createdAt: '2026-03-19T12:00:00.000Z',
            updatedAt: '2026-03-19T12:00:00.000Z',
          },
        },
      },
    }),
  );
}

describe('app shell interactions', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('uses the global search input to filter projects', async () => {
    const user = userEvent.setup();

    await renderApp();

    await user.click(screen.getByRole('button', {name: /projects/i}));
    expect(screen.getByAltText('Star Harbor Chronicle')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/global search/i), 'no matches here');

    expect(screen.queryByAltText('Star Harbor Chronicle')).not.toBeInTheDocument();
  });

  it('uses the global search input to filter characters', async () => {
    const user = userEvent.setup();

    await renderApp();

    await user.click(screen.getByRole('button', {name: /characters/i}));
    await user.click(screen.getByRole('button', {name: /new character/i}));
    await user.type(screen.getByLabelText(/character name/i), 'Aelin');
    await user.click(screen.getByRole('button', {name: /save character/i}));
    expect(screen.getByRole('heading', {name: 'Aelin'})).toBeInTheDocument();

    await user.type(screen.getByLabelText(/global search/i), 'no matches here');

    expect(screen.queryByRole('heading', {name: 'Aelin'})).not.toBeInTheDocument();
  });

  it('opens mobile navigation and switches views from the dialog', async () => {
    const user = userEvent.setup();

    await renderApp();

    await user.click(screen.getByRole('button', {name: /open navigation/i}));

    const dialog = screen.getByRole('dialog', {name: /navigation/i});
    await user.click(within(dialog).getByRole('button', {name: /projects/i}));

    expect(screen.getByRole('heading', {name: /project management/i})).toBeInTheDocument();
    expect(screen.queryByRole('dialog', {name: /navigation/i})).not.toBeInTheDocument();
  });

  it('switches every project-scoped module to the fallback project after deleting the current one', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    seedCrossModuleProjectState();
    await renderApp();

    await user.click(screen.getByRole('button', {name: /scripts/i}));
    expect(screen.getByRole('button', {name: /open script star harbor episode 1/i})).toBeInTheDocument();
    expect(screen.queryByRole('button', {name: /open script cloud city pilot/i})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /projects/i}));
    await user.click(screen.getByRole('button', {name: /inspect star harbor chronicle/i}));
    const drawer = screen.getByRole('dialog', {name: /project details/i});
    await user.click(within(drawer).getByRole('button', {name: /delete project/i}));

    await user.click(screen.getByRole('button', {name: /scripts/i}));
    expect(screen.getByRole('button', {name: /open script cloud city pilot/i})).toBeInTheDocument();
    expect(screen.queryByRole('button', {name: /open script star harbor episode 1/i})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /visuals/i}));
    const visualHistory = screen.getByRole('region', {name: /visual history/i});
    expect(within(visualHistory).getByRole('button', {name: /open visual cloud city market towers/i})).toBeInTheDocument();
    expect(within(visualHistory).queryByRole('button', {name: /open visual star harbor dock at sunrise/i})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /^qa$/i}));
    const sessionList = await screen.findByRole('region', {name: /session list/i});
    expect(within(sessionList).getByRole('button', {name: /open session cloud city session 1/i})).toBeInTheDocument();
    expect(within(sessionList).queryByRole('button', {name: /open session star harbor chronicle session 1/i})).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /assets/i}));
    expect(screen.getByText('Cloud City Board')).toBeInTheDocument();
    expect(screen.queryByText('Star Harbor Board')).not.toBeInTheDocument();
  });
});


