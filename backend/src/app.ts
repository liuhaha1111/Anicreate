import 'express-async-errors';
import express, {type Express, type NextFunction, type Request, type Response} from 'express';
import {AuthError} from './lib/auth/requireUser.js';
import {registerContextRoutes} from './routes/context.js';
import {registerDocumentRoutes} from './routes/documents.js';
import {registerQaRoutes} from './routes/qa.js';

export interface CreateAppOptions {
  registerRoutes?: (app: Express) => void;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({limit: '1mb'}));

  app.get('/health', (_request, response) => {
    response.status(200).json({status: 'ok'});
  });

  registerDocumentRoutes(app);
  registerContextRoutes(app);
  registerQaRoutes(app);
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
