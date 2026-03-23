import type {Express} from 'express';
import {Router} from 'express';
import {
  createQaResponse,
  type CreateQaResponseDeps,
} from '../services/qa/createQaResponse.js';
import {
  listQaMessages,
  type ListQaMessagesDeps,
} from '../services/qa/listQaMessages.js';
import {
  listQaSessions,
  type ListQaSessionsDeps,
} from '../services/qa/listQaSessions.js';
import {
  retryQaMessage,
  type RetryQaMessageDeps,
} from '../services/qa/retryQaMessage.js';

export interface QaRouterDeps extends CreateQaResponseDeps {
  listQaSessionsFn?: typeof listQaSessions;
  listQaMessagesFn?: typeof listQaMessages;
  retryQaMessageFn?: typeof retryQaMessage;
  sessionsStore?: ListQaSessionsDeps['store'];
  messagesStore?: ListQaMessagesDeps['store'];
  retryStore?: RetryQaMessageDeps['store'];
}

export function createQaRouter(deps: QaRouterDeps = {}) {
  const router = Router();

  router.get('/projects/:projectId/qa/sessions', async (request, response) => {
    const result = await (deps.listQaSessionsFn ?? listQaSessions)(
      {
        request,
        projectId: request.params.projectId,
      },
      {
        getAdminClient: deps.getAdminClient,
        createRequestClient: deps.createRequestClient,
        requireUserFn: deps.requireUserFn,
        requireProjectAccessFn: deps.requireProjectAccessFn,
        store: deps.sessionsStore,
      },
    );

    response.status(200).json(result);
  });

  router.get('/projects/:projectId/qa/sessions/:sessionId/messages', async (request, response) => {
    const result = await (deps.listQaMessagesFn ?? listQaMessages)(
      {
        request,
        projectId: request.params.projectId,
        sessionId: request.params.sessionId,
      },
      {
        getAdminClient: deps.getAdminClient,
        createRequestClient: deps.createRequestClient,
        requireUserFn: deps.requireUserFn,
        requireProjectAccessFn: deps.requireProjectAccessFn,
        store: deps.messagesStore,
      },
    );

    response.status(200).json(result);
  });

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

  router.post('/projects/:projectId/qa/sessions/:sessionId/messages/:messageId/retry', async (request, response) => {
    const result = await (deps.retryQaMessageFn ?? retryQaMessage)(
      {
        request,
        projectId: request.params.projectId,
        sessionId: request.params.sessionId,
        messageId: request.params.messageId,
      },
      {
        getAdminClient: deps.getAdminClient,
        createRequestClient: deps.createRequestClient,
        requireUserFn: deps.requireUserFn,
        requireProjectAccessFn: deps.requireProjectAccessFn,
        embeddingProvider: deps.embeddingProvider,
        chatProvider: deps.chatProvider,
        model: deps.model,
        store: deps.retryStore,
      },
    );

    response.status(200).json(result);
  });

  return router;
}

export function registerQaRoutes(app: Express, deps: QaRouterDeps = {}) {
  app.use('/api', createQaRouter(deps));
}
