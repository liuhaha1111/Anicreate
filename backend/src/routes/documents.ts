import type {Express} from 'express';
import {Router} from 'express';
import {
  createDocumentUpload,
  type CreateDocumentUploadDeps,
} from '../services/documents/createDocumentUpload.js';
import {
  listProjectDocuments,
  type ListProjectDocumentsDeps,
} from '../services/documents/listProjectDocuments.js';
import {
  retryDocumentIngestion,
  type RetryDocumentIngestionDeps,
} from '../services/ingestion/retryDocumentIngestion.js';
import {
  triggerDocumentProcessing,
  type TriggerDocumentProcessingDeps,
} from '../services/ingestion/triggerDocumentProcessing.js';

export interface DocumentsRouterDeps extends CreateDocumentUploadDeps {
  listProjectDocumentsFn?: typeof listProjectDocuments;
  documentsStore?: ListProjectDocumentsDeps['store'];
  triggerDocumentProcessingFn?: typeof triggerDocumentProcessing;
  processingStore?: TriggerDocumentProcessingDeps['store'];
  processingEmbeddingProvider?: TriggerDocumentProcessingDeps['embeddingProvider'];
  processingEmbeddingModel?: TriggerDocumentProcessingDeps['embeddingModel'];
  retryDocumentIngestionFn?: typeof retryDocumentIngestion;
  retryStore?: RetryDocumentIngestionDeps['store'];
}

export function createDocumentsRouter(deps: DocumentsRouterDeps = {}) {
  const router = Router();

  router.get('/projects/:projectId/documents', async (request, response) => {
    const result = await (deps.listProjectDocumentsFn ?? listProjectDocuments)(
      {
        request,
        projectId: request.params.projectId,
      },
      {
        getAdminClient: deps.getAdminClient,
        createRequestClient: deps.createRequestClient,
        requireUserFn: deps.requireUserFn,
        requireProjectAccessFn: deps.requireProjectAccessFn,
        store: deps.documentsStore,
      },
    );

    response.status(200).json(result);
  });

  router.post('/projects/:projectId/documents', async (request, response) => {
    const result = await createDocumentUpload(
      {
        request,
        projectId: request.params.projectId,
        filename: String(request.body?.filename ?? ''),
        mimeType: String(request.body?.mimeType ?? ''),
      },
      deps,
    );

    response.status(201).json(result);
  });

  router.post('/projects/:projectId/documents/:documentId/process', async (request, response) => {
    const result = await (deps.triggerDocumentProcessingFn ?? triggerDocumentProcessing)(
      {
        request,
        projectId: request.params.projectId,
        documentId: request.params.documentId,
      },
      {
        getAdminClient: deps.getAdminClient,
        createRequestClient: deps.createRequestClient,
        requireUserFn: deps.requireUserFn,
        requireProjectAccessFn: deps.requireProjectAccessFn,
        store: deps.processingStore,
        embeddingProvider: deps.processingEmbeddingProvider,
        embeddingModel: deps.processingEmbeddingModel,
      },
    );

    response.status(202).json(result);
  });

  router.post('/projects/:projectId/documents/:documentId/retry', async (request, response) => {
    const result = await (deps.retryDocumentIngestionFn ?? retryDocumentIngestion)(
      {
        request,
        projectId: request.params.projectId,
        documentId: request.params.documentId,
      },
      {
        getAdminClient: deps.getAdminClient,
        createRequestClient: deps.createRequestClient,
        requireUserFn: deps.requireUserFn,
        requireProjectAccessFn: deps.requireProjectAccessFn,
        store: deps.retryStore ?? deps.processingStore,
        embeddingProvider: deps.processingEmbeddingProvider,
        embeddingModel: deps.processingEmbeddingModel,
      },
    );

    response.status(202).json(result);
  });

  return router;
}

export function registerDocumentRoutes(app: Express, deps: DocumentsRouterDeps = {}) {
  app.use('/api', createDocumentsRouter(deps));
}
