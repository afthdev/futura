import { createServer } from 'node:http';
import { isGoogleAuthEnabled } from './lib/betterAuth.js';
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
    `Storage: ${store.mode} | Rate limit: ${store.rateLimitMode} | Google OAuth: ${
      isGoogleAuthEnabled() ? 'enabled' : 'not configured'
    }`
  );
  if (store.mode !== 'postgres') {
    console.warn(
      'DATABASE_URL is not set — running in local fallback mode. Configure Neon Postgres (DATABASE_URL) for multi-user persistence.'
    );
  }
});
