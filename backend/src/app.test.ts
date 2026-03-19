import type {Server} from 'node:http';
import {afterEach, describe, expect, it} from 'vitest';
import {createApp} from './app.js';
import {AuthError} from './lib/auth/requireUser.js';

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
              return;
            }

            resolve();
          });
        }),
    ),
  );
});

async function startApp() {
  const app = createApp({
    registerRoutes(expressApp) {
      expressApp.get('/protected', async () => {
        throw new AuthError(401, 'Missing bearer token');
      });
    },
  });

  const server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, () => {
      resolve(listeningServer);
    });
  });

  servers.push(server);

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Expected an ephemeral TCP listener');
  }

  return `http://127.0.0.1:${address.port}`;
}

describe('createApp', () => {
  it('handles async AuthError responses through the app error middleware', async () => {
    const baseUrl = await startApp();
    const response = await fetch(`${baseUrl}/protected`);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({error: 'Missing bearer token'});
  });
});
