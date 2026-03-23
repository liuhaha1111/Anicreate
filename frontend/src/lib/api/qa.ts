import type {HttpClient} from './http';

export type QaMessageStatus = 'completed' | 'failed';

export interface QaCitation {
  sourceType: 'entity_snapshot' | 'document_chunk';
  sourceId: string;
  title: string;
  excerpt: string;
  entityType?: string;
  entityId?: string;
  documentId?: string;
  chunkIndex?: number;
}

export interface QaSessionSummary {
  id: string;
  projectId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface QaMessageRecord {
  id: string;
  projectId: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations: QaCitation[];
  grounded: boolean | null;
  partialContext: boolean;
  status: QaMessageStatus;
  failureReason: string | null;
  createdAt: string;
}

export interface AskQaQuestionInput {
  projectId: string;
  question: string;
  sessionId?: string | null;
}

export interface AskQaQuestionResult {
  sessionId: string;
  answer: string;
  grounded: boolean;
  confidence: 'low' | 'medium' | 'high';
  citations: QaCitation[];
  partialContext: boolean;
  status: QaMessageStatus;
  failureReason: string | null;
}

export function createQaApi(client: HttpClient) {
  return {
    listSessions(projectId: string) {
      return client.request<QaSessionSummary[]>(`/api/projects/${projectId}/qa/sessions`);
    },
    listMessages(projectId: string, sessionId: string) {
      return client.request<QaMessageRecord[]>(`/api/projects/${projectId}/qa/sessions/${sessionId}/messages`);
    },
    askQuestion(input: AskQaQuestionInput) {
      return client.request<AskQaQuestionResult>(`/api/projects/${input.projectId}/qa`, {
        method: 'POST',
        body: {
          question: input.question,
          sessionId: input.sessionId ?? null,
        },
      });
    },
    retryMessage(projectId: string, sessionId: string, messageId: string) {
      return client.request<AskQaQuestionResult>(`/api/projects/${projectId}/qa/sessions/${sessionId}/messages/${messageId}/retry`, {
        method: 'POST',
      });
    },
  };
}
