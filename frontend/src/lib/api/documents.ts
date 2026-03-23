import type {HttpClient} from './http';

export interface ProjectDocumentRecord {
  id: string;
  projectId: string;
  filename: string;
  mimeType: string;
  status: 'uploaded' | 'processing' | 'ready' | 'failed';
  summary: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDocumentUploadInput {
  projectId: string;
  filename: string;
  mimeType: string;
}

export interface CreateDocumentUploadResult {
  documentId: string;
  uploadTarget: {
    bucket: 'qa-documents';
    path: string;
    contentType: string;
  };
}

export interface RetryDocumentResult {
  documentId: string;
  status: 'queued' | 'processing' | 'ready' | 'failed';
}

export function createDocumentsApi(client: HttpClient) {
  return {
    listDocuments(projectId: string) {
      return client.request<ProjectDocumentRecord[]>(`/api/projects/${projectId}/documents`);
    },
    createUpload(input: CreateDocumentUploadInput) {
      return client.request<CreateDocumentUploadResult>(`/api/projects/${input.projectId}/documents`, {
        method: 'POST',
        body: {
          filename: input.filename,
          mimeType: input.mimeType,
        },
      });
    },
    processDocument(projectId: string, documentId: string) {
      return client.request<RetryDocumentResult>(`/api/projects/${projectId}/documents/${documentId}/process`, {
        method: 'POST',
      });
    },
    retryDocument(projectId: string, documentId: string) {
      return client.request<RetryDocumentResult>(`/api/projects/${projectId}/documents/${documentId}/retry`, {
        method: 'POST',
      });
    },
  };
}
