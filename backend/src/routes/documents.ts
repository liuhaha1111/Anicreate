import type {Express} from 'express';
import {Router} from 'express';
import {
  createDocumentUpload,
  type CreateDocumentUploadDeps,
} from '../services/documents/createDocumentUpload.js';

export interface DocumentsRouterDeps extends CreateDocumentUploadDeps {}

export function createDocumentsRouter(deps: DocumentsRouterDeps = {}) {
  const router = Router();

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

  return router;
}

export function registerDocumentRoutes(app: Express, deps: DocumentsRouterDeps = {}) {
  app.use('/api', createDocumentsRouter(deps));
}
