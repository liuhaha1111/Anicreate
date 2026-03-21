import type {SupabaseClient} from '@supabase/supabase-js';
import {AuthError} from '../../lib/auth/requireProjectAccess.js';
import type {
  DocumentProcessingStore,
  StoredDocument,
  StoredDocumentChunk,
  StoredIngestionJob,
} from './processDocumentJob.js';

export interface StoredIngestionJobWithStatus extends StoredIngestionJob {
  status: 'queued' | 'processing' | 'succeeded' | 'failed';
}

export interface TriggerDocumentRecord extends StoredDocument {
  status: 'uploaded' | 'processing' | 'ready' | 'failed';
}

export interface TriggerDocumentProcessingStore extends DocumentProcessingStore {
  getDocumentById(documentId: string, projectId: string): Promise<TriggerDocumentRecord | null>;
  getLatestJobForDocument(documentId: string): Promise<StoredIngestionJobWithStatus | null>;
  claimQueuedJob(jobId: string): Promise<boolean>;
  hasStorageObject(storagePath: string): Promise<boolean>;
  readDocumentBytes(storagePath: string): Promise<Uint8Array>;
}

function isStorageNotFound(message: string) {
  return /not found|does not exist|no such/i.test(message);
}

export function createDocumentProcessingStore(requestClient: SupabaseClient): TriggerDocumentProcessingStore {
  return {
    async getDocumentById(documentId, projectId) {
      const {data, error} = await requestClient
        .from('documents')
        .select('id,project_id,mime_type,storage_path,status')
        .eq('id', documentId)
        .eq('project_id', projectId)
        .maybeSingle();

      if (error) {
        throw new AuthError(500, `Failed to load document: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        id: String(data.id),
        projectId: String(data.project_id),
        mimeType: String(data.mime_type ?? ''),
        storagePath: String(data.storage_path ?? ''),
        status: (data.status ?? 'uploaded') as TriggerDocumentRecord['status'],
      };
    },

    async getLatestJobForDocument(documentId) {
      const {data, error} = await requestClient
        .from('ingestion_jobs')
        .select('id,document_id,project_id,status')
        .eq('document_id', documentId)
        .order('created_at', {ascending: false})
        .limit(1)
        .maybeSingle();

      if (error) {
        throw new AuthError(500, `Failed to load ingestion job: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        id: String(data.id),
        documentId: String(data.document_id),
        projectId: String(data.project_id),
        status: (data.status ?? 'queued') as StoredIngestionJobWithStatus['status'],
      };
    },

    async getJob(jobId) {
      const {data, error} = await requestClient
        .from('ingestion_jobs')
        .select('id,document_id,project_id')
        .eq('id', jobId)
        .maybeSingle();

      if (error) {
        throw new AuthError(500, `Failed to load ingestion job: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        id: String(data.id),
        documentId: String(data.document_id),
        projectId: String(data.project_id),
      };
    },

    async getDocument(documentId) {
      const {data, error} = await requestClient
        .from('documents')
        .select('id,project_id,mime_type,storage_path')
        .eq('id', documentId)
        .maybeSingle();

      if (error) {
        throw new AuthError(500, `Failed to load document: ${error.message}`);
      }

      if (!data) {
        return null;
      }

      return {
        id: String(data.id),
        projectId: String(data.project_id),
        mimeType: String(data.mime_type ?? ''),
        storagePath: String(data.storage_path ?? ''),
      };
    },

    async replaceChunks(documentId, projectId, chunks) {
      const {error: deleteError} = await requestClient.from('document_chunks').delete().eq('document_id', documentId);
      if (deleteError) {
        throw new AuthError(500, `Failed to clear document chunks: ${deleteError.message}`);
      }

      if (chunks.length === 0) {
        return;
      }

      const rows = chunks.map((chunk: StoredDocumentChunk) => ({
        document_id: documentId,
        project_id: projectId,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        embedding: chunk.embedding,
      }));

      const {error: insertError} = await requestClient.from('document_chunks').insert(rows);
      if (insertError) {
        throw new AuthError(500, `Failed to store document chunks: ${insertError.message}`);
      }
    },

    async updateDocumentStatus(documentId, payload) {
      const {error} = await requestClient
        .from('documents')
        .update({
          status: payload.status,
          failure_reason: payload.failureReason,
        })
        .eq('id', documentId);

      if (error) {
        throw new AuthError(500, `Failed to update document status: ${error.message}`);
      }
    },

    async updateJobStatus(jobId, payload) {
      const {error} = await requestClient
        .from('ingestion_jobs')
        .update({
          status: payload.status,
          error_message: payload.errorMessage,
        })
        .eq('id', jobId);

      if (error) {
        throw new AuthError(500, `Failed to update ingestion job status: ${error.message}`);
      }
    },

    async claimQueuedJob(jobId) {
      const {data, error} = await requestClient
        .from('ingestion_jobs')
        .update({
          status: 'processing',
          error_message: null,
        })
        .eq('id', jobId)
        .eq('status', 'queued')
        .select('id')
        .maybeSingle();

      if (error) {
        throw new AuthError(500, `Failed to claim ingestion job: ${error.message}`);
      }

      return Boolean(data);
    },

    async hasStorageObject(storagePath) {
      const {data, error} = await requestClient.storage.from('qa-documents').exists(storagePath);
      if (error) {
        if (isStorageNotFound(error.message)) {
          return false;
        }

        throw new AuthError(500, `Failed to check storage object: ${error.message}`);
      }

      return Boolean(data);
    },

    async readDocumentBytes(storagePath) {
      const {data, error} = await requestClient.storage.from('qa-documents').download(storagePath);
      if (error || !data) {
        throw new Error(error?.message ?? 'storage object not found');
      }

      const buffer = await data.arrayBuffer();
      return new Uint8Array(buffer);
    },
  };
}
