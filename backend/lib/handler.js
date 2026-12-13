import { users } from '../users.js';
import {
  generateRandomToken,
  hashToken,
  normalizeUsername,
  parseCookies,
  SESSION_TTL_MS,
  timingSafeEqualStrings,
  verifyPassword,
} from './auth.js';
import {
  applyHeaders,
  buildCsrfCookie,
  buildSessionCookie,
  getClientIp,
  HttpError,
  readJson,
  send,
} from './http.js';
import { createStore } from './store.js';
import { validateWeddingPlanPayload } from './validatePlan.js';

export function createHandler({
  store = createStore(),
  httpsMode,
  requirePersistentOnVercel = Boolean(process.env.VERCEL),
} = {}) {
  store.ensureStore();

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

  function getSessionCookieName(useHttps) {
    // TODO(security): __Secure- prefix and Secure flag require HTTPS; enabled automatically on Vercel / TLS.
    return useHttps ? '__Secure-futura_session' : 'futura_session';
  }

  async function getAuthenticatedSession(req, cookieName) {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[cookieName];
    if (!rawToken || typeof rawToken !== 'string') return null;
    const session = await store.findSessionByHash(hashToken(rawToken));
    if (!session || !users[session.username]) return null;
    return session;
  }

  async function issueSession(username, user) {
    const rawToken = generateRandomToken(32);
    const idHash = hashToken(rawToken);
    const csrfToken = generateRandomToken(24);
    const now = Date.now();
    await store.createSession({
      idHash,
      userId: user.id,
      username,
      csrfToken,
      expiresAt: now + SESSION_TTL_MS,
      createdAt: new Date(now).toISOString(),
    });
    return { rawToken, csrfToken };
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
    const sessionCookieName = getSessionCookieName(useHttps);

    try {
      if (method === 'GET' && pathname === '/') {
        return send(res, 200, {
          name: 'futura-backend',
          storage: store.mode,
          endpoints: [
            'GET /api/health',
            'GET /api/auth/csrf',
            'GET /api/auth/session',
            'POST /api/auth/login',
            'POST /api/auth/logout',
            'GET /api/plan',
            'PUT /api/plan',
          ],
        });
      }

      if (method === 'GET' && pathname === '/api/health') {
        return send(res, 200, { ok: true, storage: store.mode });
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

      if (method === 'GET' && pathname === '/api/auth/csrf') {
        const session = await getAuthenticatedSession(req, sessionCookieName);
        if (session) {
          return send(res, 200, { csrfToken: session.csrfToken });
        }
        const preAuthCsrf = generateRandomToken(24);
        return send(
          res,
          200,
          { csrfToken: preAuthCsrf },
          {
            'Set-Cookie': buildCsrfCookie(preAuthCsrf, {
              maxAgeSec: 3600,
              httpsMode: useHttps,
              crossOrigin,
            }),
          }
        );
      }

      if (method === 'GET' && pathname === '/api/auth/session') {
        const session = await getAuthenticatedSession(req, sessionCookieName);
        if (!session) {
          return send(res, 401, {
            authenticated: false,
            storage: store.mode,
          });
        }
        return send(res, 200, {
          authenticated: true,
          user: { id: session.userId, username: session.username },
          csrfToken: session.csrfToken,
          storage: store.mode,
        });
      }

      if (method === 'POST' || method === 'PUT') {
        const ct = String(req.headers['content-type'] || '').toLowerCase();
        if (!ct.includes('application/json')) {
          return send(res, 415, { error: 'Content-Type must be application/json.' });
        }
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        if (requirePersistentOnVercel && store.mode === 'memory') {
          return send(res, 503, {
            error:
              'Persistent storage is not configured on the backend. Add Upstash Redis (KV_REST_API_URL and KV_REST_API_TOKEN).',
          });
        }

        const loginRate = await store.checkRateLimit(`login:${clientIp}`, {
          windowMs: 15 * 60_000,
          max: 12,
        });
        if (!loginRate.allowed) {
          return send(
            res,
            429,
            { error: 'Too many login attempts. Please wait and try again.' },
            { 'Retry-After': String(loginRate.retryAfterSec) }
          );
        }

        const cookies = parseCookies(req.headers.cookie);
        const csrfCookie = cookies.futura_csrf || '';
        const csrfHeader = String(req.headers['x-csrf-token'] || '');
        if (!timingSafeEqualStrings(csrfCookie, csrfHeader)) {
          return send(res, 403, { error: 'Invalid or missing CSRF token.' });
        }

        const body = await readJson(req);
        const username = normalizeUsername(body.username);
        const password = typeof body.password === 'string' ? body.password : '';
        const user = username ? users[username] : null;

        if (!user || !verifyPassword(user, password)) {
          return send(res, 401, { error: 'Invalid username or password.' });
        }

        const { rawToken, csrfToken } = await issueSession(username, user);
        return send(
          res,
          200,
          {
            authenticated: true,
            user: { id: user.id, username },
            csrfToken,
            storage: store.mode,
          },
          {
            'Set-Cookie': buildSessionCookie(sessionCookieName, rawToken, {
              maxAgeSec: SESSION_TTL_MS / 1000,
              httpsMode: useHttps,
              crossOrigin,
            }),
          }
        );
      }

      const session = await getAuthenticatedSession(req, sessionCookieName);
      if (!session) {
        return send(res, 401, { error: 'Authentication required.' });
      }

      if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
        const csrfHeader = String(req.headers['x-csrf-token'] || '');
        if (!timingSafeEqualStrings(session.csrfToken, csrfHeader)) {
          return send(res, 403, { error: 'Invalid or missing CSRF token.' });
        }
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        await store.deleteUserSessions(session.username);
        return send(
          res,
          200,
          { ok: true },
          {
            'Set-Cookie': buildSessionCookie(sessionCookieName, '', {
              maxAgeSec: 0,
              httpsMode: useHttps,
              crossOrigin,
            }),
          }
        );
      }

      if (method === 'GET' && pathname === '/api/plan') {
        const saved = await store.getPlan(session.username);
        if (!saved) {
          return send(res, 200, { plan: null, updatedAt: null, storage: store.mode });
        }
        return send(res, 200, {
          plan: saved.plan,
          updatedAt: saved.updatedAt,
          storage: store.mode,
        });
      }

      if (method === 'PUT' && pathname === '/api/plan') {
        if (requirePersistentOnVercel && store.mode === 'memory') {
          return send(res, 503, {
            error:
              'Persistent storage is not configured on the backend. Add Upstash Redis (KV_REST_API_URL and KV_REST_API_TOKEN).',
          });
        }

        const body = await readJson(req);
        const validated = validateWeddingPlanPayload(body?.plan ?? body);
        if (!validated) {
          return send(res, 400, { error: 'Invalid wedding plan payload.' });
        }

        const updatedAt = new Date().toISOString();
        await store.savePlan(session.username, validated, updatedAt);
        return send(res, 200, { plan: validated, updatedAt, storage: store.mode });
      }

      return send(res, 404, { error: 'Not found' });
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) {
        console.error('Unhandled backend error:', error instanceof Error ? error.message : 'unknown');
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
