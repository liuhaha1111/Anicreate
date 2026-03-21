import {useEffect} from 'react';
import {render, screen, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import App from '@/App';
import {AuthProvider, type AuthSession, useAuth} from '@/auth/AuthProvider';
import {APP_STATE_SCHEMA_VERSION, APP_STATE_STORAGE_KEY, DEFAULT_APP_STATE} from '@/data/mockAppState';
import {createHttpClient} from '@/lib/api/http';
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

function createAuthClient(session: AuthSession | null) {
  const unsubscribe = vi.fn();

  return {
    auth: {
      getSession: vi.fn().mockResolvedValue({data: {session}, error: null}),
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

function renderApp(session: AuthSession | null) {
  const client = createAuthClient(session);

  return {
    client,
    ...render(
      <AuthProvider client={client}>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </AuthProvider>,
    ),
  };
}

function seedQaView() {
  localStorage.setItem(
    APP_STATE_STORAGE_KEY,
    JSON.stringify({
      ...DEFAULT_APP_STATE,
      schemaVersion: APP_STATE_SCHEMA_VERSION,
      ui: {
        ...DEFAULT_APP_STATE.ui,
        currentView: 'qa',
      },
    }),
  );
}

function RequestProbe({fetchFn}: {fetchFn: typeof fetch}) {
  const {getAccessToken} = useAuth();

  useEffect(() => {
    const client = createHttpClient({
      baseUrl: 'https://api.example.test',
      fetchFn,
      getAccessToken,
    });

    void client.request('/projects/project-a/qa', {
      method: 'POST',
      body: {question: 'What happened at the harbor dock?'},
    });
  }, [fetchFn, getAccessToken]);

  return null;
}

describe('auth bootstrap', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders a signed-out state when there is no Supabase session', async () => {
    renderApp(null);

    expect(await screen.findByRole('heading', {name: /sign in to continue/i})).toBeInTheDocument();
    expect(screen.queryByText(/local demo state active/i)).not.toBeInTheDocument();
  });

  it('renders the QA workspace when a Supabase session is present', async () => {
    seedQaView();

    renderApp(createSession());

    expect(await screen.findByRole('heading', {name: /knowledge qa/i})).toBeInTheDocument();
    expect(screen.getByText(/current project: star harbor chronicle/i)).toBeInTheDocument();
  });

  it('sends the bearer token from auth context in API requests', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ok: true}),
      text: async () => JSON.stringify({ok: true}),
    });
    const client = createAuthClient(createSession());

    render(
      <AuthProvider client={client}>
        <RequestProbe fetchFn={fetchFn as typeof fetch} />
      </AuthProvider>,
    );

    await waitFor(() => expect(fetchFn).toHaveBeenCalledTimes(1));

    const [, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer token-member-a');
    expect(headers.get('Content-Type')).toBe('application/json');
  });
});

