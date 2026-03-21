import 'express-async-errors';
import express, {type Express, type NextFunction, type Request, type Response} from 'express';
import {getEnv} from './config/env.js';
import type {AppRuntime} from './runtime/providers.js';
import {AuthError} from './lib/auth/requireUser.js';
import {registerContextRoutes} from './routes/context.js';
import {registerDocumentRoutes} from './routes/documents.js';
import {registerQaRoutes} from './routes/qa.js';

export interface CreateAppOptions {
  runtime?: AppRuntime;
  registerRoutes?: (app: Express) => void;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const embeddingModel = options.runtime?.embeddingProvider ? getEnv().embeddingModel : undefined;

  app.disable('x-powered-by');
  app.use(express.json({limit: '1mb'}));

  app.get('/health', (_request, response) => {
    response.status(200).json({status: 'ok'});
  });

  registerDocumentRoutes(app, {
    processingEmbeddingProvider: options.runtime?.embeddingProvider,
    processingEmbeddingModel: embeddingModel,
  });
  registerContextRoutes(app, {
    embeddingProvider: options.runtime?.embeddingProvider,
    embeddingModel,
  });
  registerQaRoutes(app, {
    chatProvider: options.runtime?.chatProvider,
    embeddingProvider: options.runtime?.embeddingProvider,
  });
  options.registerRoutes?.(app);

  app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    if (error instanceof AuthError) {
      response.status(error.statusCode).json({error: error.message});
      return;
    }

    next(error);
  });

  return app;
}
