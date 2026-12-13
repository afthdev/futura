import { createServer } from 'node:http';
import { createHandler } from './lib/handler.js';
import { createStore } from './lib/store.js';

const port = Number(process.env.PORT ?? 4000);
const host = '127.0.0.1';
const store = createStore();
const handler = createHandler({ store });

const server = createServer(handler);

server.listen(port, host, () => {
  console.log(`Futura backend listening on http://${host}:${port}`);
  console.log(
    `Storage: ${store.mode}${store.mode === 'file' ? ` (${store.dataFile})` : ''}`
  );
  if (store.mode === 'memory') {
    console.warn(
      'No KV storage configured — data will not persist on Vercel. Set KV_REST_API_URL and KV_REST_API_TOKEN.'
    );
  }
});
