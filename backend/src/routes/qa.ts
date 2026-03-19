import type {Express} from 'express';
import {Router} from 'express';
import {
  createQaResponse,
  type CreateQaResponseDeps,
} from '../services/qa/createQaResponse.js';

export interface QaRouterDeps extends CreateQaResponseDeps {}

export function createQaRouter(deps: QaRouterDeps = {}) {
  const router = Router();

  router.post('/projects/:projectId/qa', async (request, response) => {
    const result = await createQaResponse(
      {
        request,
        projectId: request.params.projectId,
        question: String(request.body?.question ?? ''),
        sessionId: request.body?.sessionId ? String(request.body.sessionId) : null,
      },
      deps,
    );

    response.status(200).json(result);
  });

  return router;
}

export function registerQaRoutes(app: Express, deps: QaRouterDeps = {}) {
  app.use('/api', createQaRouter(deps));
}
