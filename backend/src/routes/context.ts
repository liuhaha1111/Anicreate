import type {Express} from 'express';
import {Router} from 'express';
import {
  upsertProjectContext,
  type UpsertProjectContextDeps,
} from '../services/context/upsertProjectContext.js';

export interface ContextRouterDeps extends UpsertProjectContextDeps {}

export function createContextRouter(deps: ContextRouterDeps = {}) {
  const router = Router();

  router.post('/projects/:projectId/context/sync', async (request, response) => {
    const result = await upsertProjectContext(
      {
        request,
        projectId: request.params.projectId,
        payload: request.body,
      },
      deps,
    );

    response.status(200).json(result);
  });

  return router;
}

export function registerContextRoutes(app: Express, deps: ContextRouterDeps = {}) {
  app.use('/api', createContextRouter(deps));
}
