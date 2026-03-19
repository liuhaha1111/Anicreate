import express, {type NextFunction, type Request, type Response} from 'express';
import {AuthError} from './lib/auth/requireUser.js';

export function createApp() {
  const app = express();

  app.use(express.json({limit: '1mb'}));

  app.get('/health', (_request, response) => {
    response.status(200).json({status: 'ok'});
  });

  app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    if (error instanceof AuthError) {
      response.status(error.statusCode).json({error: error.message});
      return;
    }

    next(error);
  });

  return app;
}
