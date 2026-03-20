import {createApp} from './app.js';
import {getEnv} from './config/env.js';
import {buildAppRuntime} from './runtime/providers.js';

const env = getEnv();
const runtime = buildAppRuntime(env);
const app = createApp({runtime});

app.listen(env.port, () => {
  console.log(`[backend] listening on port ${env.port}`);
});
