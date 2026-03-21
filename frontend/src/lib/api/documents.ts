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
  };
}
