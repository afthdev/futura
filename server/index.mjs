import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createRateLimiter,
  generateRandomToken,
  hashPassword,
  hashToken,
  normalizeUsername,
  parseCookies,
  SESSION_TTL_MS,
  timingSafeEqualStrings,
  validatePasswordStrength,
  validateUsername,
  verifyPassword,
} from './auth.mjs';
import { openDatabase } from './db.mjs';
import { validateWeddingPlanPayload } from './validatePlan.mjs';

const MAX_JSON_BYTES = 2 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function setSecurityHeaders(res, { isApi = false, isHtml = false } = {}) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (isApi) {
    res.setHeader('Cache-Control', 'no-store');
  }
  if (isHtml) {
    // TODO(security): 'unsafe-inline' in style-src supports dynamic progress bar widths and pixel avatar color styles; all text uses React JSX auto-escaping.
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none';"
    );
  }
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  setSecurityHeaders(res, { isApi: true });
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', () => {
      reject(Object.assign(new Error('Request read error'), { statusCode: 400 }));
    });
  });
}

function buildSessionCookie(name, value, { maxAgeSec, httpsMode }) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (typeof maxAgeSec === 'number') {
    parts.push(`Max-Age=${maxAgeSec}`);
  }
  if (httpsMode) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function buildCsrfCookie(value, { maxAgeSec, httpsMode }) {
  const parts = [`futura_csrf=${encodeURIComponent(value)}`, 'Path=/', 'SameSite=Lax'];
  if (typeof maxAgeSec === 'number') {
    parts.push(`Max-Age=${maxAgeSec}`);
  }
  if (httpsMode) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function createFuturaServer({
  dbPath,
  staticDir = path.resolve(process.cwd(), 'dist'),
  httpsMode = process.env.FUTURA_HTTPS === '1',
} = {}) {
  const db = openDatabase(dbPath);
  const staticRoot = path.resolve(staticDir);

  // TODO(security): __Host- cookie prefix and Secure flag require HTTPS; enabled when FUTURA_HTTPS=1 in production TLS deployments.
  const sessionCookieName = httpsMode ? '__Host-futura_session' : 'futura_session';

  const authRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 12 });
  const apiRateLimit = createRateLimiter({ windowMs: 60 * 1000, max: 120 });

  const stmtUserCount = db.prepare('SELECT COUNT(*) AS count FROM users');
  const stmtFindUserByName = db.prepare(
    'SELECT id, username, password_hash FROM users WHERE username = ?'
  );
  const stmtInsertUser = db.prepare(
    'INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)'
  );
  const stmtUpdatePassword = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?');

  const stmtInsertSession = db.prepare(
    'INSERT INTO sessions (id_hash, user_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const stmtFindSession = db.prepare(`
    SELECT s.id_hash, s.user_id, s.csrf_token, s.expires_at, u.username
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id_hash = ?
  `);
  const stmtDeleteSessionByHash = db.prepare('DELETE FROM sessions WHERE id_hash = ?');
  const stmtDeleteUserSessions = db.prepare('DELETE FROM sessions WHERE user_id = ?');
  const stmtPruneExpired = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  const stmtGetPlan = db.prepare('SELECT plan_json, updated_at FROM wedding_plans WHERE user_id = ?');
  const stmtUpsertPlan = db.prepare(`
    INSERT INTO wedding_plans (user_id, plan_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      plan_json = excluded.plan_json,
      updated_at = excluded.updated_at
  `);

  function getAuthenticatedSession(req) {
    stmtPruneExpired.run(Date.now());
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[sessionCookieName];
    if (!rawToken || typeof rawToken !== 'string') return null;
    const idHash = hashToken(rawToken);
    const row = stmtFindSession.get(idHash);
    if (!row || row.expires_at <= Date.now()) {
      if (row) stmtDeleteSessionByHash.run(idHash);
      return null;
    }
    return {
      idHash: row.id_hash,
      userId: row.user_id,
      username: row.username,
      csrfToken: row.csrf_token,
    };
  }

  function createSessionForUser(userId) {
    const rawToken = generateRandomToken(32);
    const idHash = hashToken(rawToken);
    const csrfToken = generateRandomToken(24);
    const now = Date.now();
    stmtInsertSession.run(idHash, userId, csrfToken, now + SESSION_TTL_MS, new Date(now).toISOString());
    return { rawToken, csrfToken };
  }

  function hasUsers() {
    const row = stmtUserCount.get();
    return Boolean(row && row.count > 0);
  }

  const server = http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = urlObj.pathname;
    const clientIp = req.socket?.remoteAddress || '127.0.0.1';

    if (pathname.startsWith('/api/')) {
      const allowedMethods = new Set(['GET', 'POST', 'PUT', 'DELETE', 'HEAD']);
      if (!allowedMethods.has(method)) {
        return sendJson(res, 405, { error: 'Method not allowed.' });
      }

      const rate = apiRateLimit(clientIp);
      if (!rate.allowed) {
        return sendJson(
          res,
          429,
          { error: 'Too many requests. Please slow down.' },
          { 'Retry-After': String(rate.retryAfterSec) }
        );
      }

      // CSRF token bootstrap
      if (method === 'GET' && pathname === '/api/auth/csrf') {
        const session = getAuthenticatedSession(req);
        if (session) {
          return sendJson(res, 200, { csrfToken: session.csrfToken });
        }
        const preAuthCsrf = generateRandomToken(24);
        return sendJson(
          res,
          200,
          { csrfToken: preAuthCsrf },
          {
            'Set-Cookie': buildCsrfCookie(preAuthCsrf, { maxAgeSec: 3600, httpsMode }),
          }
        );
      }

      // Session inspection
      if (method === 'GET' && pathname === '/api/auth/session') {
        const session = getAuthenticatedSession(req);
        if (!session) {
          return sendJson(res, 401, {
            authenticated: false,
            hasUsers: hasUsers(),
          });
        }
        return sendJson(res, 200, {
          authenticated: true,
          user: { id: session.userId, username: session.username },
          csrfToken: session.csrfToken,
        });
      }

      // Enforce JSON Content-Type for mutating API routes
      if (method === 'POST' || method === 'PUT') {
        const ct = String(req.headers['content-type'] || '').toLowerCase();
        if (!ct.includes('application/json')) {
          return sendJson(res, 415, { error: 'Content-Type must be application/json.' });
        }
      }

      // Register account
      if (method === 'POST' && pathname === '/api/auth/register') {
        const authRate = authRateLimit(`reg:${clientIp}`);
        if (!authRate.allowed) {
          return sendJson(
            res,
            429,
            { error: 'Too many authentication attempts. Try again later.' },
            { 'Retry-After': String(authRate.retryAfterSec) }
          );
        }

        const cookies = parseCookies(req.headers.cookie);
        const csrfCookie = cookies.futura_csrf || '';
        const csrfHeader = String(req.headers['x-csrf-token'] || '');
        if (!timingSafeEqualStrings(csrfCookie, csrfHeader)) {
          return sendJson(res, 403, { error: 'Invalid or missing CSRF token.' });
        }

        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return sendJson(res, err.statusCode || 400, { error: err.message });
        }

        if (!validateUsername(body.username)) {
          return sendJson(res, 400, {
            error: 'Username must be 3-32 characters (letters, numbers, ., _, -).',
          });
        }
        const pwError = validatePasswordStrength(body.password);
        if (pwError) {
          return sendJson(res, 400, { error: pwError });
        }

        const username = normalizeUsername(body.username);
        if (stmtFindUserByName.get(username)) {
          return sendJson(res, 409, { error: 'Username is already taken.' });
        }

        const userId = `usr-${crypto.randomUUID()}`;
        const passwordHash = hashPassword(body.password);
        stmtInsertUser.run(userId, username, passwordHash, new Date().toISOString());

        const { rawToken, csrfToken } = createSessionForUser(userId);
        return sendJson(
          res,
          201,
          {
            authenticated: true,
            user: { id: userId, username },
            csrfToken,
          },
          {
            'Set-Cookie': buildSessionCookie(sessionCookieName, rawToken, {
              maxAgeSec: SESSION_TTL_MS / 1000,
              httpsMode,
            }),
          }
        );
      }

      // Sign in
      if (method === 'POST' && pathname === '/api/auth/login') {
        const authRate = authRateLimit(`login:${clientIp}`);
        if (!authRate.allowed) {
          return sendJson(
            res,
            429,
            { error: 'Too many login attempts. Please wait and try again.' },
            { 'Retry-After': String(authRate.retryAfterSec) }
          );
        }

        const cookies = parseCookies(req.headers.cookie);
        const csrfCookie = cookies.futura_csrf || '';
        const csrfHeader = String(req.headers['x-csrf-token'] || '');
        if (!timingSafeEqualStrings(csrfCookie, csrfHeader)) {
          return sendJson(res, 403, { error: 'Invalid or missing CSRF token.' });
        }

        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return sendJson(res, err.statusCode || 400, { error: err.message });
        }

        const username = normalizeUsername(body.username);
        const password = typeof body.password === 'string' ? body.password : '';
        const user = username ? stmtFindUserByName.get(username) : null;

        if (!user || !verifyPassword(password, user.password_hash)) {
          return sendJson(res, 401, { error: 'Invalid username or password.' });
        }

        const { rawToken, csrfToken } = createSessionForUser(user.id);
        return sendJson(
          res,
          200,
          {
            authenticated: true,
            user: { id: user.id, username: user.username },
            csrfToken,
          },
          {
            'Set-Cookie': buildSessionCookie(sessionCookieName, rawToken, {
              maxAgeSec: SESSION_TTL_MS / 1000,
              httpsMode,
            }),
          }
        );
      }

      // All endpoints below require authenticated session + session-bound CSRF on mutations
      const session = getAuthenticatedSession(req);
      if (!session) {
        return sendJson(res, 401, { error: 'Authentication required.' });
      }

      if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
        const csrfHeader = String(req.headers['x-csrf-token'] || '');
        if (!timingSafeEqualStrings(session.csrfToken, csrfHeader)) {
          return sendJson(res, 403, { error: 'Invalid or missing CSRF token.' });
        }
      }

      // Logout (invalidates all active sessions for this user)
      if (method === 'POST' && pathname === '/api/auth/logout') {
        stmtDeleteUserSessions.run(session.userId);
        return sendJson(
          res,
          200,
          { ok: true },
          {
            'Set-Cookie': buildSessionCookie(sessionCookieName, '', {
              maxAgeSec: 0,
              httpsMode,
            }),
          }
        );
      }

      // Change password
      if (method === 'POST' && pathname === '/api/auth/password') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return sendJson(res, err.statusCode || 400, { error: err.message });
        }

        const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
        const user = stmtFindUserByName.get(session.username);
        if (!user || !verifyPassword(currentPassword, user.password_hash)) {
          return sendJson(res, 401, { error: 'Current password is incorrect.' });
        }
        const pwError = validatePasswordStrength(newPassword);
        if (pwError) {
          return sendJson(res, 400, { error: pwError });
        }

        const nextHash = hashPassword(newPassword);
        stmtUpdatePassword.run(nextHash, session.userId);
        // Rotate all sessions on password change
        stmtDeleteUserSessions.run(session.userId);
        const { rawToken, csrfToken } = createSessionForUser(session.userId);
        return sendJson(
          res,
          200,
          { ok: true, csrfToken },
          {
            'Set-Cookie': buildSessionCookie(sessionCookieName, rawToken, {
              maxAgeSec: SESSION_TTL_MS / 1000,
              httpsMode,
            }),
          }
        );
      }

      // Get wedding plan (scoped strictly to authenticated user_id)
      if (method === 'GET' && pathname === '/api/plan') {
        const row = stmtGetPlan.get(session.userId);
        if (!row) {
          return sendJson(res, 200, { plan: null, updatedAt: null });
        }
        try {
          const parsed = JSON.parse(row.plan_json);
          return sendJson(res, 200, { plan: parsed, updatedAt: row.updated_at });
        } catch {
          return sendJson(res, 500, { error: 'Stored wedding plan could not be loaded.' });
        }
      }

      // Save wedding plan (scoped strictly to authenticated user_id)
      if (method === 'PUT' && pathname === '/api/plan') {
        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return sendJson(res, err.statusCode || 400, { error: err.message });
        }

        const validated = validateWeddingPlanPayload(body?.plan ?? body);
        if (!validated) {
          return sendJson(res, 400, { error: 'Invalid wedding plan payload.' });
        }

        const updatedAt = new Date().toISOString();
        stmtUpsertPlan.run(session.userId, JSON.stringify(validated), updatedAt);
        return sendJson(res, 200, { plan: validated, updatedAt });
      }

      return sendJson(res, 404, { error: 'API endpoint not found.' });
    }

    // Serve built static assets if present
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405);
      res.end('Method not allowed');
      return;
    }

    if (!fs.existsSync(staticRoot)) {
      res.writeHead(404);
      res.end('Frontend build not found. Run npm run build or use Vite dev server.');
      return;
    }

    const cleanRel = decodeURIComponent(pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
    let resolved = path.resolve(staticRoot, cleanRel);
    if (!resolved.startsWith(staticRoot + path.sep) && resolved !== path.join(staticRoot, 'index.html')) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      resolved = path.join(staticRoot, 'index.html');
    }

    const ext = path.extname(resolved).toLowerCase();
    setSecurityHeaders(res, { isHtml: ext === '.html' });
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    if (method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved).pipe(res);
  });

  server.on('close', () => {
    try {
      db.close();
    } catch {
      // ignore double close
    }
  });

  return { server, db };
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const port = Number(process.env.PORT || 8787);
  const host = '127.0.0.1';
  const { server } = createFuturaServer();
  server.listen(port, host, () => {
    console.log(`Futura backend listening on http://${host}:${port}`);
  });
}
