import {createApp} from './app.js';
import {getEnv} from './config/env.js';

const app = createApp();
const env = getEnv();

app.listen(env.port, () => {
  console.log(`[backend] listening on port ${env.port}`);
});
