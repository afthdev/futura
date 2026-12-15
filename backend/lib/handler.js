import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { generateRandomToken, parseCookies, timingSafeEqualStrings } from './auth.js';
import { createBetterAuth, isGoogleAuthEnabled } from './betterAuth.js';
import {
  applyHeaders,
  buildCsrfCookie,
  getClientIp,
  HttpError,
  readJson,
  send,
} from './http.js';
import { createStore } from './store.js';
import { validateWeddingPlanPayload } from './validatePlan.js';

export function createHandler({
  store = createStore(),
  auth,
  httpsMode,
  google,
  requirePersistentOnVercel = Boolean(process.env.VERCEL),
} = {}) {
  store.ensureStore();

  const resolvedHttpsDefault =
    typeof httpsMode === 'boolean'
      ? httpsMode
      : Boolean(process.env.VERCEL || process.env.FUTURA_HTTPS === '1');

  const authInstance =
    auth ??
    createBetterAuth({
      mode: store.mode === 'postgres' ? 'postgres' : 'memory',
      httpsMode: resolvedHttpsDefault,
      google,
      useUpstashSecondary: store.rateLimitMode === 'kv',
    });

  const authNodeHandler = toNodeHandler(authInstance);
  const googleEnabled = isGoogleAuthEnabled(google);

  function isHttpsRequest(req) {
    if (typeof httpsMode === 'boolean') return httpsMode;
    if (process.env.VERCEL || process.env.FUTURA_HTTPS === '1') return true;
    return req.headers['x-forwarded-proto'] === 'https';
  }

  function isCrossOriginRequest(req) {
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (!origin || !host) return false;
    try {
      return new URL(origin).host !== host;
    } catch {
      return false;
    }
  }

  function getCsrfCookieName(useHttps) {
    return useHttps ? '__Secure-futura_csrf' : 'futura_csrf';
  }

  async function getAuthenticatedSession(req) {
    const session = await authInstance.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user?.id) return null;
    return session;
  }

  return async function handler(req, res) {
    applyHeaders(req, res);

    const method = (req.method || 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const { pathname } = new URL(req.url ?? '/', 'http://127.0.0.1');
    const clientIp = getClientIp(req);
    const useHttps = isHttpsRequest(req);
    const crossOrigin = isCrossOriginRequest(req);
    const csrfCookieName = getCsrfCookieName(useHttps);

    try {
      if (method === 'GET' && pathname === '/') {
        return send(res, 200, {
          name: 'futura-backend',
          storage: store.mode,
          rateLimitStorage: store.rateLimitMode,
          auth: {
            provider: 'better-auth',
            emailAndPassword: true,
            googleEnabled,
          },
          endpoints: [
            'GET /api/health',
            'GET /api/csrf',
            'ALL /api/auth/*',
            'GET /api/plan',
            'PUT /api/plan',
          ],
        });
      }

      if (method === 'GET' && pathname === '/api/health') {
        return send(res, 200, {
          ok: true,
          storage: store.mode,
          rateLimitStorage: store.rateLimitMode,
          auth: {
            googleEnabled,
          },
        });
      }

      const apiRate = await store.checkRateLimit(`api:${clientIp}`, {
        windowMs: 60_000,
        max: 120,
      });
      if (!apiRate.allowed) {
        return send(
          res,
          429,
          { error: 'Too many requests. Please slow down.' },
          { 'Retry-After': String(apiRate.retryAfterSec) }
        );
      }

      if (pathname === '/api/auth' || pathname.startsWith('/api/auth/')) {
        if (requirePersistentOnVercel && store.mode !== 'postgres') {
          return send(res, 503, {
            error:
              'PostgreSQL database is not configured on the backend. Connect Neon Postgres (DATABASE_URL) and run migrations.',
          });
        }

        // Restore original /api/auth/<subpath> when invoked via Vercel rewrite (/api/auth?__authPath=...)
        const parsedUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
        if (parsedUrl.pathname === '/api/auth' && parsedUrl.searchParams.has('__authPath')) {
          const subpath = parsedUrl.searchParams
            .getAll('__authPath')
            .join('/')
            .replace(/^\/+/, '');
          parsedUrl.searchParams.delete('__authPath');
          const qs = parsedUrl.searchParams.toString();
          req.url = `/api/auth/${subpath}${qs ? `?${qs}` : ''}`;
        }

        await authNodeHandler(req, res);
        return;
      }

      if (method === 'GET' && pathname === '/api/csrf') {
        const csrfToken = generateRandomToken(24);
        return send(
          res,
          200,
          { csrfToken },
          {
            'Set-Cookie': buildCsrfCookie(csrfToken, {
              name: csrfCookieName,
              maxAgeSec: 3600,
              httpsMode: useHttps,
              crossOrigin,
            }),
          }
        );
      }

      if (method === 'POST' || method === 'PUT') {
        const ct = String(req.headers['content-type'] || '').toLowerCase();
        if (!ct.includes('application/json')) {
          return send(res, 415, { error: 'Content-Type must be application/json.' });
        }
      }

      if (pathname === '/api/plan' && (method === 'GET' || method === 'PUT')) {
        const session = await getAuthenticatedSession(req);
        if (!session) {
          return send(res, 401, { error: 'Authentication required.' });
        }

        if (method === 'GET') {
          const saved = await store.getPlan(session.user.id);
          if (!saved) {
            return send(res, 200, { plan: null, updatedAt: null, storage: store.mode });
          }
          return send(res, 200, {
            plan: saved.plan,
            updatedAt: saved.updatedAt,
            storage: store.mode,
          });
        }

        // PUT /api/plan requires double-submit CSRF validation in addition to HttpOnly session cookie
        const cookies = parseCookies(req.headers.cookie);
        const csrfCookie = cookies[csrfCookieName] || '';
        const csrfHeader = String(req.headers['x-csrf-token'] || '');
        if (!timingSafeEqualStrings(csrfCookie, csrfHeader)) {
          return send(res, 403, { error: 'Invalid or missing CSRF token.' });
        }

        if (requirePersistentOnVercel && store.mode !== 'postgres') {
          return send(res, 503, {
            error:
              'PostgreSQL database is not configured on the backend. Connect Neon Postgres (DATABASE_URL) and run migrations.',
          });
        }

        const body = await readJson(req);
        const validated = validateWeddingPlanPayload(body?.plan ?? body);
        if (!validated) {
          return send(res, 400, { error: 'Invalid wedding plan payload.' });
        }

        const updatedAt = new Date().toISOString();
        await store.savePlan(session.user.id, validated, updatedAt);
        return send(res, 200, { plan: validated, updatedAt, storage: store.mode });
      }

      return send(res, 404, { error: 'Not found' });
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) {
        console.error(
          'Unhandled backend error:',
          error instanceof Error ? error.message : 'unknown'
        );
      }
      return send(res, status, {
        error: status === 500 ? 'Internal server error' : error.message,
      });
    }
  };
}

let cachedHandler;

export function handler(req, res) {
  if (!cachedHandler) {
    cachedHandler = createHandler();
  }
  return cachedHandler(req, res);
}
