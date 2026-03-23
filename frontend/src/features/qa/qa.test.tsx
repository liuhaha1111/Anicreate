import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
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

function createAuthClient(fetchUpload = vi.fn().mockResolvedValue({data: {path: 'uploaded'}, error: null})) {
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
    storage: {
      from: vi.fn(() => ({
        upload: fetchUpload,
      })),
    },
  };
}

function seedQaViewWithLocalPrototype() {
  localStorage.setItem(
    APP_STATE_STORAGE_KEY,
    JSON.stringify({
      ...DEFAULT_APP_STATE,
      schemaVersion: APP_STATE_SCHEMA_VERSION,
      ui: {
        ...DEFAULT_APP_STATE.ui,
        currentView: 'qa',
      },
      entities: {
        ...DEFAULT_APP_STATE.entities,
        projects: {
          ...DEFAULT_APP_STATE.entities.projects,
          'project-star-harbor': {
            ...DEFAULT_APP_STATE.entities.projects['project-star-harbor'],
            qaSessionIds: ['qa-local-1'],
          },
        },
        qaSessions: {
          'qa-local-1': {
            id: 'qa-local-1',
            projectId: 'project-star-harbor',
            title: 'Local Prototype Session',
            messageIds: ['qa-local-message-1'],
            createdAt: '2026-03-19T08:00:00.000Z',
            updatedAt: '2026-03-19T08:05:00.000Z',
          },
        },
        qaMessages: {
          'qa-local-message-1': {
            id: 'qa-local-message-1',
            projectId: 'project-star-harbor',
            sessionId: 'qa-local-1',
            role: 'assistant',
            content: 'This local prototype answer should not render once remote QA is active.',
            createdAt: '2026-03-19T08:05:00.000Z',
          },
        },
      },
    }),
  );
}

function renderAuthedApp(authClient: ReturnType<typeof createAuthClient>) {
  return render(
    <AuthProvider client={authClient}>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </AuthProvider>,
  );
}

describe('knowledge qa remote workspace', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    localStorage.clear();
  });

  it('loads remote sessions and messages instead of the local prototype state', async () => {
    seedQaViewWithLocalPrototype();
    const authClient = createAuthClient();
    const fetchFn = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));

      if (url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([
          {
            id: 'qa-remote-1',
            projectId: 'project-star-harbor',
            title: 'Remote Dock Session',
            createdAt: '2026-03-19T09:00:00.000Z',
            updatedAt: '2026-03-19T09:10:00.000Z',
          },
        ]);
      }

      if (url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions/qa-remote-1/messages')) {
        return createJsonResponse([
          {
            id: 'remote-message-1',
            projectId: 'project-star-harbor',
            sessionId: 'qa-remote-1',
            role: 'assistant',
            content: 'Remote answer already stored for the harbor dock.',
            citations: [],
            grounded: true,
            partialContext: false,
            status: 'completed',
            failureReason: null,
            createdAt: '2026-03-19T09:10:00.000Z',
          },
        ]);
      }

      if (url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        return createJsonResponse([]);
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    expect(await screen.findByRole('button', {name: /open session remote dock session/i})).toBeInTheDocument();
    expect(await screen.findByText(/remote answer already stored for the harbor dock/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', {name: /open session local prototype session/i})).not.toBeInTheDocument();
    expect(screen.queryByText(/this local prototype answer should not render/i)).not.toBeInTheDocument();
  });

  it('uploads a document, triggers processing, and refreshes the server-backed document status', async () => {
    seedQaViewWithLocalPrototype();
    const uploadFn = vi.fn().mockResolvedValue({data: {path: 'studio-a/project-star-harbor/doc-uploaded/dock-brief.txt'}, error: null});
    const authClient = createAuthClient(uploadFn);
    const requestLog: string[] = [];
    let documentsRequestCount = 0;
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? 'GET';
      requestLog.push(`${method} ${url.pathname}`);

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        documentsRequestCount += 1;

        if (documentsRequestCount === 1) {
          return createJsonResponse([]);
        }

        return createJsonResponse([
          {
            id: 'doc-uploaded',
            projectId: 'project-star-harbor',
            filename: 'dock-brief.txt',
            mimeType: 'text/plain',
            status: 'processing',
            summary: null,
            failureReason: null,
            createdAt: '2026-03-19T08:20:00.000Z',
            updatedAt: '2026-03-19T08:21:00.000Z',
          },
          {
            id: 'doc-ready',
            projectId: 'project-star-harbor',
            filename: 'project-context.md',
            mimeType: 'text/markdown',
            status: 'ready',
            summary: 'Core project context',
            failureReason: null,
            createdAt: '2026-03-19T07:00:00.000Z',
            updatedAt: '2026-03-19T07:10:00.000Z',
          },
          {
            id: 'doc-failed',
            projectId: 'project-star-harbor',
            filename: 'broken-notes.txt',
            mimeType: 'text/plain',
            status: 'failed',
            summary: null,
            failureReason: 'Parse failure',
            createdAt: '2026-03-19T06:00:00.000Z',
            updatedAt: '2026-03-19T06:10:00.000Z',
          },
        ]);
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        return createJsonResponse({
          documentId: 'doc-uploaded',
          uploadTarget: {
            bucket: 'qa-documents',
            path: 'studio-a/project-star-harbor/doc-uploaded/dock-brief.txt',
            contentType: 'text/plain',
          },
        }, 201);
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/documents/doc-uploaded/process')) {
        return createJsonResponse({
          documentId: 'doc-uploaded',
          status: 'processing',
        }, 202);
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    const fileInput = await screen.findByLabelText(/upload knowledge document/i);
    await userEvent.upload(fileInput, new File(['Dock brief'], 'dock-brief.txt', {type: 'text/plain'}));

    await waitFor(() => expect(uploadFn).toHaveBeenCalledTimes(1));

    const documentPanel = screen.getByRole('region', {name: /document library/i});
    expect(await within(documentPanel).findByText('dock-brief.txt')).toBeInTheDocument();
    expect(within(documentPanel).queryByText(/^uploaded$/i)).not.toBeInTheDocument();
    expect(within(documentPanel).getByText(/processing/i)).toBeInTheDocument();
    expect(within(documentPanel).getByText(/ready/i)).toBeInTheDocument();
    expect(within(documentPanel).getByText(/failed/i)).toBeInTheDocument();

    const createUploadIndex = requestLog.indexOf('POST /api/projects/project-star-harbor/documents');
    const processIndex = requestLog.indexOf('POST /api/projects/project-star-harbor/documents/doc-uploaded/process');
    const refreshedDocumentsIndex = requestLog.lastIndexOf('GET /api/projects/project-star-harbor/documents');

    expect(createUploadIndex).toBeGreaterThan(-1);
    expect(processIndex).toBeGreaterThan(createUploadIndex);
    expect(refreshedDocumentsIndex).toBeGreaterThan(processIndex);
  });

  it('syncs project context before asking a question and renders citation cards from the backend answer', async () => {
    seedQaViewWithLocalPrototype();
    const authClient = createAuthClient();
    const requestLog: string[] = [];
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? 'GET';
      requestLog.push(`${method} ${url.pathname}`);

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        return createJsonResponse([]);
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/context/sync')) {
        return createJsonResponse({snapshotCount: 5});
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/qa')) {
        return createJsonResponse({
          sessionId: 'qa-generated-1',
          answer: 'Aelin finds the dormant machine at the harbor dock.',
          grounded: true,
          confidence: 'high',
          citations: [
            {
              sourceType: 'document_chunk',
              sourceId: 'chunk-a',
              title: 'Dock Notes',
              excerpt: 'The harbor dock is where the dormant machine reactivates.',
              documentId: 'doc-ready',
              chunkIndex: 0,
            },
          ],
          partialContext: false,
          status: 'completed',
          failureReason: null,
        });
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    await userEvent.type(await screen.findByLabelText(/message composer/i), 'Where does Aelin find the dormant machine?');
    await userEvent.click(screen.getByRole('button', {name: /send message/i}));

    expect(await screen.findByText(/aelin finds the dormant machine at the harbor dock/i)).toBeInTheDocument();
    expect(screen.getByText('Dock Notes')).toBeInTheDocument();
    expect(screen.getByText(/the harbor dock is where the dormant machine reactivates/i)).toBeInTheDocument();
    expect(requestLog.indexOf('POST /api/projects/project-star-harbor/context/sync')).toBeGreaterThan(-1);
    expect(requestLog.indexOf('POST /api/projects/project-star-harbor/context/sync')).toBeLessThan(
      requestLog.indexOf('POST /api/projects/project-star-harbor/qa'),
    );
  });

  it('renders the backend insufficiency response without fake citation cards', async () => {
    seedQaViewWithLocalPrototype();
    const authClient = createAuthClient();
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? 'GET';

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        return createJsonResponse([]);
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/context/sync')) {
        return createJsonResponse({snapshotCount: 3});
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/qa')) {
        return createJsonResponse({
          sessionId: 'qa-generated-2',
          answer: 'The current project materials do not provide enough evidence to answer that confidently yet.',
          grounded: false,
          confidence: 'low',
          citations: [],
          partialContext: false,
          status: 'completed',
          failureReason: null,
        });
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    await userEvent.type(await screen.findByLabelText(/message composer/i), 'What is the machine serial number?');
    await userEvent.click(screen.getByRole('button', {name: /send message/i}));

    expect(await screen.findByText(/do not provide enough evidence/i)).toBeInTheDocument();
    expect(screen.queryByText(/sources/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Dock Notes')).not.toBeInTheDocument();
  });

  it('renders a failed assistant card without citations when the backend returns a failed response', async () => {
    seedQaViewWithLocalPrototype();
    const authClient = createAuthClient();
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? 'GET';

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        return createJsonResponse([]);
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/context/sync')) {
        return createJsonResponse({snapshotCount: 3});
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/qa')) {
        return createJsonResponse({
          sessionId: 'qa-generated-3',
          answer: 'The grounded answer could not be generated right now. Please try again.',
          grounded: false,
          confidence: 'low',
          citations: [
            {
              sourceType: 'document_chunk',
              sourceId: 'chunk-a',
              title: 'Dock Notes',
              excerpt: 'The harbor dock is where the dormant machine reactivates.',
              documentId: 'doc-ready',
              chunkIndex: 0,
            },
          ],
          partialContext: false,
          status: 'failed',
          failureReason: 'OpenAI response parse failed',
        });
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    await userEvent.type(await screen.findByLabelText(/message composer/i), 'Where does Aelin find the dormant machine?');
    await userEvent.click(screen.getByRole('button', {name: /send message/i}));

    expect(await screen.findByText(/assistant response failed/i)).toBeInTheDocument();
    expect(screen.getByText(/openai response parse failed/i)).toBeInTheDocument();
    expect(screen.getByText(/could not be generated right now/i)).toBeInTheDocument();
    expect(screen.queryByText('Dock Notes')).not.toBeInTheDocument();
  });
  it('shows a retry action for failed documents and refreshes the document status after retrying', async () => {
    seedQaViewWithLocalPrototype();
    const authClient = createAuthClient();
    let documentsRequestCount = 0;
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? 'GET';

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        documentsRequestCount += 1;

        if (documentsRequestCount === 1) {
          return createJsonResponse([
            {
              id: 'doc-failed',
              projectId: 'project-star-harbor',
              filename: 'broken-notes.txt',
              mimeType: 'text/plain',
              status: 'failed',
              summary: null,
              failureReason: 'Parse failure',
              createdAt: '2026-03-19T06:00:00.000Z',
              updatedAt: '2026-03-19T06:10:00.000Z',
            },
          ]);
        }

        return createJsonResponse([
          {
            id: 'doc-failed',
            projectId: 'project-star-harbor',
            filename: 'broken-notes.txt',
            mimeType: 'text/plain',
            status: 'processing',
            summary: null,
            failureReason: null,
            createdAt: '2026-03-19T06:00:00.000Z',
            updatedAt: '2026-03-19T06:12:00.000Z',
          },
        ]);
      }

      if (method === 'POST' && url.pathname.endsWith('/api/projects/project-star-harbor/documents/doc-failed/retry')) {
        return createJsonResponse({
          documentId: 'doc-failed',
          status: 'processing',
        });
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    const retryButton = await screen.findByRole('button', {name: /retry broken-notes.txt/i});
    await userEvent.click(retryButton);

    await waitFor(() =>
      expect(fetchFn).toHaveBeenCalledWith(
        expect.stringContaining('/api/projects/project-star-harbor/documents/doc-failed/retry'),
        expect.objectContaining({method: 'POST'}),
      ),
    );
    expect(await screen.findByText(/processing/i)).toBeInTheDocument();
    expect(screen.queryByText(/parse failure/i)).not.toBeInTheDocument();
  });

  it('shows a retry action for failed assistant responses and refreshes the session messages after retrying', async () => {
    seedQaViewWithLocalPrototype();
    const authClient = createAuthClient();
    let messageRequestCount = 0;
    const fetchFn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? 'GET';

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions')) {
        return createJsonResponse([
          {
            id: 'qa-remote-1',
            projectId: 'project-star-harbor',
            title: 'Remote Dock Session',
            createdAt: '2026-03-19T09:00:00.000Z',
            updatedAt: '2026-03-19T09:10:00.000Z',
          },
        ]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions/qa-remote-1/messages')) {
        messageRequestCount += 1;

        if (messageRequestCount === 1) {
          return createJsonResponse([
            {
              id: 'user-message-1',
              projectId: 'project-star-harbor',
              sessionId: 'qa-remote-1',
              role: 'user',
              content: 'Where does Aelin find the dormant machine?',
              citations: [],
              grounded: true,
              partialContext: false,
              status: 'completed',
              failureReason: null,
              createdAt: '2026-03-19T09:09:00.000Z',
            },
            {
              id: 'assistant-message-1',
              projectId: 'project-star-harbor',
              sessionId: 'qa-remote-1',
              role: 'assistant',
              content: 'The grounded answer could not be generated right now. Please try again.',
              citations: [],
              grounded: false,
              partialContext: false,
              status: 'failed',
              failureReason: 'OpenAI response parse failed',
              createdAt: '2026-03-19T09:10:00.000Z',
            },
          ]);
        }

        return createJsonResponse([
          {
            id: 'user-message-1',
            projectId: 'project-star-harbor',
            sessionId: 'qa-remote-1',
            role: 'user',
            content: 'Where does Aelin find the dormant machine?',
            citations: [],
            grounded: true,
            partialContext: false,
            status: 'completed',
            failureReason: null,
            createdAt: '2026-03-19T09:09:00.000Z',
          },
          {
            id: 'assistant-message-1',
            projectId: 'project-star-harbor',
            sessionId: 'qa-remote-1',
            role: 'assistant',
            content: 'The grounded answer could not be generated right now. Please try again.',
            citations: [],
            grounded: false,
            partialContext: false,
            status: 'failed',
            failureReason: 'OpenAI response parse failed',
            createdAt: '2026-03-19T09:10:00.000Z',
          },
          {
            id: 'assistant-message-2',
            projectId: 'project-star-harbor',
            sessionId: 'qa-remote-1',
            role: 'assistant',
            content: 'Aelin finds the dormant machine at the harbor dock.',
            citations: [],
            grounded: true,
            partialContext: false,
            status: 'completed',
            failureReason: null,
            createdAt: '2026-03-19T09:12:00.000Z',
          },
        ]);
      }

      if (method === 'GET' && url.pathname.endsWith('/api/projects/project-star-harbor/documents')) {
        return createJsonResponse([]);
      }

      if (
        method === 'POST' &&
        url.pathname.endsWith('/api/projects/project-star-harbor/qa/sessions/qa-remote-1/messages/assistant-message-1/retry')
      ) {
        return createJsonResponse({
          sessionId: 'qa-remote-1',
          answer: 'Aelin finds the dormant machine at the harbor dock.',
          grounded: true,
          confidence: 'high',
          citations: [],
          partialContext: false,
          status: 'completed',
          failureReason: null,
        });
      }

      return createJsonResponse({error: 'Unexpected route'}, 404);
    });

    vi.stubGlobal('fetch', fetchFn);
    renderAuthedApp(authClient);

    expect(await screen.findByText(/openai response parse failed/i)).toBeInTheDocument();

    const retryButton = await screen.findByRole('button', {name: /retry assistant response/i});
    await userEvent.click(retryButton);

    await waitFor(() =>
      expect(fetchFn).toHaveBeenCalledWith(
        expect.stringContaining('/api/projects/project-star-harbor/qa/sessions/qa-remote-1/messages/assistant-message-1/retry'),
        expect.objectContaining({method: 'POST'}),
      ),
    );
    expect(await screen.findByText(/aelin finds the dormant machine at the harbor dock/i)).toBeInTheDocument();
  });
});
