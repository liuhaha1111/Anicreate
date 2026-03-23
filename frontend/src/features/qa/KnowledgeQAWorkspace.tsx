import {MessageSquarePlus, Send, Sparkles} from 'lucide-react';
import {useEffect, useState} from 'react';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import {useOptionalAuth} from '@/auth/AuthProvider';
import DocumentUploadPanel from '@/features/qa/DocumentUploadPanel';
import CitationList from '@/features/qa/CitationList';
import useProjectContextSync from '@/features/qa/useProjectContextSync';
import {createContextApi, type ProjectContextSyncPayload} from '@/lib/api/context';
import {createDocumentsApi, type ProjectDocumentRecord} from '@/lib/api/documents';
import {createHttpClient} from '@/lib/api/http';
import {
  createQaApi,
  type QaMessageRecord,
  type QaSessionSummary,
} from '@/lib/api/qa';
import {
  selectAssetsByProject,
  selectCharactersByProject,
  selectCurrentProject,
  selectScenesByScript,
  selectScriptsByProject,
  selectVisualsByProject,
} from '@/state/appSelectors';
import {useAppState} from '@/state/AppStateContext';

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function buildSessionTitle(question: string) {
  return question.trim().slice(0, 80) || 'New QA Session';
}

function createClientId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeMessages(messages: QaMessageRecord[]) {
  return messages.map((message) => ({
    ...message,
    status: message.status ?? 'completed',
    failureReason: message.failureReason ?? null,
  }));
}

function buildProjectContextPayload(
  state: ReturnType<typeof useAppState>['state'],
  projectId: string,
): ProjectContextSyncPayload {
  const project = state.entities.projects[projectId];
  const scripts = selectScriptsByProject(state, projectId);

  return {
    project: {...project},
    characters: selectCharactersByProject(state, projectId).map((character) => ({...character})),
    scripts: scripts.map((script) => ({...script})),
    scenes: scripts.flatMap((script) => selectScenesByScript(state, script.id).map((scene) => ({...scene}))),
    visuals: selectVisualsByProject(state, projectId).map((visual) => ({...visual})),
    assets: selectAssetsByProject(state, projectId).map((asset) => ({...asset})),
  };
}

function SessionList({
  onCreate,
  onSelect,
  selectedSessionId,
  sessions,
}: {
  onCreate: () => void;
  onSelect: (sessionId: string) => void;
  selectedSessionId: string | null;
  sessions: QaSessionSummary[];
}) {
  return (
    <section aria-label="Session List" className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-white">Sessions</h2>
          <p className="mt-1 text-sm text-stone-400">Remote QA threads are stored per project on the backend.</p>
        </div>
        <button aria-label="New Session" className="rounded-xl bg-[#00b4d8] px-4 py-2 text-sm font-medium text-white" onClick={onCreate} type="button">
          <span className="flex items-center gap-2"><MessageSquarePlus className="h-4 w-4" />New Session</span>
        </button>
      </div>

      {sessions.length === 0 ? (
        <EmptyState description="Ask the first remote question to create a backend session for this project." title="No Sessions Yet" />
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const isActive = selectedSessionId === session.id;

            return (
              <button
                key={session.id}
                aria-label={`Open session ${session.title}`}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isActive ? 'border-[#00b4d8]/40 bg-[#00b4d8]/10' : 'border-white/10 bg-[#1a1c20] hover:border-white/20'
                }`}
                onClick={() => onSelect(session.id)}
                type="button"
              >
                <h3 className="text-sm font-medium text-white">{session.title}</h3>
                <p className="mt-1 text-xs text-stone-500">Updated {formatTimestamp(session.updatedAt)}</p>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SuggestedQuestions({onSelect, projectName}: {onSelect: (question: string) => void; projectName: string}) {
  const questions = [
    `What continuity risks should we watch in ${projectName}?`,
    `Which source documents best explain the dock scene?`,
    `Summarize the most important production context for ${projectName}.`,
  ];

  return (
    <section className="rounded-2xl border border-white/5 bg-[#1a1c20] p-4">
      <div className="mb-3 flex items-center gap-2 text-sm uppercase tracking-[0.24em] text-[#00b4d8]">
        <Sparkles className="h-4 w-4" />
        Suggested Questions
      </div>
      <div className="flex flex-wrap gap-2">
        {questions.map((question) => (
          <button
            key={question}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-stone-300 hover:border-[#00b4d8]/40 hover:text-white"
            onClick={() => onSelect(question)}
            type="button"
          >
            {question}
          </button>
        ))}
      </div>
    </section>
  );
}

function ChatPanel({
  draft,
  error,
  isSending,
  messages,
  onDraftChange,
  onRetryAssistant,
  onSend,
  projectName,
  retryingMessageId,
  selectedSession,
}: {
  draft: string;
  error: string | null;
  isSending: boolean;
  messages: QaMessageRecord[];
  onDraftChange: (value: string) => void;
  onRetryAssistant: (messageId: string) => Promise<void>;
  onSend: () => Promise<void>;
  projectName: string;
  retryingMessageId: string | null;
  selectedSession: QaSessionSummary | null;
}) {
  const isDisabled = !draft.trim() || isSending;

  return (
    <section className="rounded-2xl border border-white/5 bg-[#121316]/70 p-4">
      <div className="flex flex-col gap-3 border-b border-white/5 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">{selectedSession?.title ?? 'New Remote Session'}</h2>
          <p className="mt-1 text-sm text-stone-400">
            {selectedSession
              ? 'Messages in this session are loaded from the backend and grounded with project citations.'
              : `Ask the first question to create a remote QA session for ${projectName}.`}
          </p>
        </div>
        <div className="text-xs text-stone-500">{messages.length} messages</div>
      </div>

      <div className="mt-4">
        <SuggestedQuestions onSelect={onDraftChange} projectName={projectName} />
      </div>

      {error ? <p role="alert" className="mt-4 rounded-2xl border border-[#e63946]/20 bg-[#e63946]/10 px-4 py-3 text-sm text-[#ffb3b8]">{error}</p> : null}

      <section aria-label="Chat Messages" className="mt-4 min-h-[360px] space-y-4 rounded-2xl border border-white/5 bg-[#0f1013] p-4">
        {messages.length === 0 ? (
          <EmptyState description="Send a remote question to generate a grounded backend answer with citations." title="No Messages Yet" />
        ) : (
          messages.map((message) => {
            const isAssistant = message.role === 'assistant';
            const isFailedAssistant = isAssistant && message.status === 'failed';

            return (
              <article
                key={message.id}
                className={`max-w-3xl rounded-2xl border p-4 ${
                  isFailedAssistant
                    ? 'border-[#e63946]/30 bg-[#3a1115]/60 text-[#ffe3e5]'
                    : isAssistant
                      ? 'border-[#00b4d8]/20 bg-[#00b4d8]/10 text-stone-100'
                      : 'ml-auto border-white/10 bg-[#1a1c20] text-white'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-3 text-xs uppercase tracking-[0.2em] text-stone-400">
                  <span>{message.role}</span>
                  <span>{formatTimestamp(message.createdAt)}</span>
                </div>
                {isFailedAssistant ? (
                  <p className="mb-3 inline-flex rounded-full border border-[#e63946]/30 bg-[#e63946]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#ffb3b8]">
                    Assistant Response Failed
                  </p>
                ) : null}
                <p className="text-sm leading-7">{message.content}</p>
                {isFailedAssistant && message.failureReason ? (
                  <p className="mt-3 rounded-xl border border-[#e63946]/25 bg-[#120608] px-3 py-2 text-sm text-[#ffb3b8]">
                    {message.failureReason}
                  </p>
                ) : null}
                {isFailedAssistant ? (
                  <div className="mt-4 flex justify-end">
                    <button
                      aria-label="Retry Assistant Response"
                      className="rounded-xl border border-[#e63946]/35 bg-[#e63946]/10 px-4 py-2 text-sm font-medium text-[#ffd5d8] hover:border-[#e63946]/50 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={retryingMessageId === message.id}
                      onClick={() => {
                        void onRetryAssistant(message.id);
                      }}
                      type="button"
                    >
                      {retryingMessageId === message.id ? 'Retrying...' : 'Retry Response'}
                    </button>
                  </div>
                ) : null}
                {message.partialContext ? <p className="mt-3 text-xs text-amber-200">Some project documents are still processing, so this answer may be incomplete.</p> : null}
                {isAssistant && !isFailedAssistant && message.citations.length > 0 ? <CitationList citations={message.citations} /> : null}
              </article>
            );
          })
        )}
      </section>

      <form
        className="mt-4 rounded-2xl border border-white/10 bg-[#1a1c20] p-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (isDisabled) {
            return;
          }

          void onSend();
        }}
      >
        <label className="block text-sm text-stone-300">
          <span className="mb-2 block">Message Composer</span>
          <textarea
            aria-label="Message Composer"
            className="min-h-28 w-full rounded-xl border border-white/10 bg-[#121316] px-4 py-3 text-white placeholder:text-stone-600 focus:border-[#00b4d8]/50 focus:outline-none"
            onChange={(event) => onDraftChange(event.target.value)}
            placeholder="Ask about project context, continuity, documents, or grounded production decisions."
            value={draft}
          />
        </label>

        <div className="mt-4 flex justify-end">
          <button aria-label="Send Message" className="rounded-xl bg-[#e63946] px-5 py-2.5 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={isDisabled} type="submit">
            <span className="flex items-center gap-2"><Send className="h-4 w-4" />{isSending ? 'Sending...' : 'Send Message'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}

export default function KnowledgeQAWorkspace() {
  const {state} = useAppState();
  const auth = useOptionalAuth();
  const currentProject = selectCurrentProject(state);
  const [draft, setDraft] = useState('');
  const [documents, setDocuments] = useState<ProjectDocumentRecord[]>([]);
  const [sessions, setSessions] = useState<QaSessionSummary[]>([]);
  const [messagesBySession, setMessagesBySession] = useState<Record<string, QaMessageRecord[]>>({});
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [retryingDocumentId, setRetryingDocumentId] = useState<string | null>(null);
  const [retryingMessageId, setRetryingMessageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStartingFresh, setIsStartingFresh] = useState(false);
  const getAccessToken = auth?.getAccessToken ?? (async () => null);
  const [httpClient] = useState(() => createHttpClient({getAccessToken}));
  const [qaApi] = useState(() => createQaApi(httpClient));
  const [documentsApi] = useState(() => createDocumentsApi(httpClient));
  const [contextApi] = useState(() => createContextApi(httpClient));
  const {syncIfNeeded} = useProjectContextSync(contextApi.syncProjectContext);

  async function loadDocuments(projectId: string) {
    const remoteDocuments = await documentsApi.listDocuments(projectId);
    setDocuments(remoteDocuments);
  }

  async function loadMessages(projectId: string, sessionId: string) {
    const remoteMessages = await qaApi.listMessages(projectId, sessionId);
    setMessagesBySession((previous) => ({
      ...previous,
      [sessionId]: normalizeMessages(remoteMessages),
    }));
  }

  useEffect(() => {
    if (!auth || !currentProject) {
      setSessions([]);
      setDocuments([]);
      setMessagesBySession({});
      setSelectedSessionId(null);
      return;
    }

    let cancelled = false;
    setError(null);
    setIsStartingFresh(false);

    void qaApi
      .listSessions(currentProject.id)
      .then((remoteSessions) => {
        if (cancelled) {
          return;
        }

        setSessions(remoteSessions);
        setSelectedSessionId((currentSelectedSessionId) => {
          if (currentSelectedSessionId && remoteSessions.some((session) => session.id === currentSelectedSessionId)) {
            return currentSelectedSessionId;
          }

          return remoteSessions[0]?.id ?? null;
        });
      })
      .catch((nextError: unknown) => {
        if (cancelled) {
          return;
        }

        setError(nextError instanceof Error ? nextError.message : 'Failed to load remote sessions');
      });

    void documentsApi
      .listDocuments(currentProject.id)
      .then((remoteDocuments) => {
        if (cancelled) {
          return;
        }

        setDocuments(remoteDocuments);
      })
      .catch((nextError: unknown) => {
        if (cancelled) {
          return;
        }

        setError(nextError instanceof Error ? nextError.message : 'Failed to load remote documents');
      });

    return () => {
      cancelled = true;
    };
  }, [currentProject?.id, documentsApi, qaApi]);

  useEffect(() => {
    if (!auth || !currentProject || !selectedSessionId || messagesBySession[selectedSessionId]) {
      return;
    }

    let cancelled = false;

    void qaApi
      .listMessages(currentProject.id, selectedSessionId)
      .then((remoteMessages) => {
        if (cancelled) {
          return;
        }

        setMessagesBySession((previous) => ({
          ...previous,
          [selectedSessionId]: normalizeMessages(remoteMessages),
        }));
      })
      .catch((nextError: unknown) => {
        if (cancelled) {
          return;
        }

        setError(nextError instanceof Error ? nextError.message : 'Failed to load remote messages');
      });

    return () => {
      cancelled = true;
    };
  }, [currentProject?.id, messagesBySession, qaApi, selectedSessionId]);

  if (!currentProject) {
    return (
      <div className="mx-auto max-w-5xl pb-8">
        <EmptyState description="Select or create a project before starting a QA session." title="No Active Project" />
      </div>
    );
  }

  if (!auth) {
    return (
      <div className="mx-auto max-w-5xl pb-8">
        <EmptyState description="Wrap the app with the auth provider to access the remote QA workspace." title="Auth Required" />
      </div>
    );
  }

  const selectedSession = sessions.find((session) => session.id === selectedSessionId) ?? null;
  const messages = selectedSessionId ? messagesBySession[selectedSessionId] ?? [] : [];

  async function handleUpload(file: File) {
    setError(null);
    setIsUploading(true);

    try {
      const upload = await documentsApi.createUpload({
        projectId: currentProject.id,
        filename: file.name,
        mimeType: file.type || 'text/plain',
      });

      if (!auth.authClient.storage) {
        throw new Error('Supabase storage upload is not available in this environment');
      }

      const {error: uploadError} = await auth.authClient.storage
        .from(upload.uploadTarget.bucket)
        .upload(upload.uploadTarget.path, file, {
          contentType: upload.uploadTarget.contentType,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const timestamp = new Date().toISOString();
      setDocuments((previous) => [
        {
          id: upload.documentId,
          projectId: currentProject.id,
          filename: file.name,
          mimeType: upload.uploadTarget.contentType,
          status: 'uploaded',
          summary: null,
          failureReason: null,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
        ...previous.filter((document) => document.id !== upload.documentId),
      ]);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to upload document');
    } finally {
      setIsUploading(false);
    }
  }

  async function handleRetryDocument(documentId: string) {
    setError(null);
    setRetryingDocumentId(documentId);

    try {
      await documentsApi.retryDocument(currentProject.id, documentId);
      await loadDocuments(currentProject.id);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to retry document ingestion');
    } finally {
      setRetryingDocumentId(null);
    }
  }

  async function handleRetryAssistant(messageId: string) {
    if (!selectedSessionId) {
      return;
    }

    setError(null);
    setRetryingMessageId(messageId);

    try {
      await qaApi.retryMessage(currentProject.id, selectedSessionId, messageId);
      await loadMessages(currentProject.id, selectedSessionId);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to retry assistant response');
    } finally {
      setRetryingMessageId(null);
    }
  }

  async function handleSend() {
    const question = draft.trim();
    if (!question) {
      return;
    }

    setError(null);
    setIsSending(true);

    try {
      await syncIfNeeded(currentProject.id, buildProjectContextPayload(state, currentProject.id));

      const response = await qaApi.askQuestion({
        projectId: currentProject.id,
        question,
        sessionId: isStartingFresh ? null : selectedSessionId,
      });

      const sessionId = response.sessionId;
      const timestamp = new Date().toISOString();
      const userMessage: QaMessageRecord = {
        id: createClientId('user-message'),
        projectId: currentProject.id,
        sessionId,
        role: 'user',
        content: question,
        citations: [],
        grounded: true,
        partialContext: response.partialContext,
        status: 'completed',
        failureReason: null,
        createdAt: timestamp,
      };
      const assistantMessage: QaMessageRecord = {
        id: createClientId('assistant-message'),
        projectId: currentProject.id,
        sessionId,
        role: 'assistant',
        content: response.answer,
        citations: response.citations,
        grounded: response.grounded,
        partialContext: response.partialContext,
        status: response.status,
        failureReason: response.failureReason,
        createdAt: timestamp,
      };

      setMessagesBySession((previous) => ({
        ...previous,
        [sessionId]: [...(previous[sessionId] ?? []), userMessage, assistantMessage],
      }));
      setSessions((previous) => {
        const nextSession: QaSessionSummary = {
          id: sessionId,
          projectId: currentProject.id,
          title: previous.find((session) => session.id === sessionId)?.title ?? buildSessionTitle(question),
          createdAt: previous.find((session) => session.id === sessionId)?.createdAt ?? timestamp,
          updatedAt: timestamp,
        };

        return [nextSession, ...previous.filter((session) => session.id !== sessionId)].sort(
          (left, right) => right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
        );
      });
      setSelectedSessionId(sessionId);
      setIsStartingFresh(false);
      setDraft('');
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to send question');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 pb-8">
      <PageHeader
        actions={<div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-stone-300">Current project: {currentProject.name}</div>}
        subtitle={`Use real backend sessions, document ingestion, and grounded answers for ${currentProject.name}.`}
        title="Knowledge QA"
      />

      <div className="grid gap-4 2xl:grid-cols-[320px_minmax(0,1fr)_360px] xl:grid-cols-[320px_minmax(0,1fr)]">
        <SessionList
          onCreate={() => {
            setSelectedSessionId(null);
            setIsStartingFresh(true);
            setDraft('');
          }}
          onSelect={(sessionId) => {
            setSelectedSessionId(sessionId);
            setIsStartingFresh(false);
          }}
          selectedSessionId={selectedSessionId}
          sessions={sessions}
        />
        <ChatPanel
          draft={draft}
          error={error}
          isSending={isSending}
          messages={messages}
          onDraftChange={setDraft}
          onRetryAssistant={handleRetryAssistant}
          onSend={handleSend}
          projectName={currentProject.name}
          retryingMessageId={retryingMessageId}
          selectedSession={selectedSession}
        />
        <DocumentUploadPanel
          documents={documents}
          isUploading={isUploading}
          onRetry={handleRetryDocument}
          onUpload={handleUpload}
          retryingDocumentId={retryingDocumentId}
        />
      </div>
    </div>
  );
}
