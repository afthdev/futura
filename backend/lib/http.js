const DEFAULT_ORIGINS = [
  'http://localhost:5176',
  'http://127.0.0.1:5176',
  'http://localhost:4176',
  'http://127.0.0.1:4176',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const MAX_JSON_BYTES = 2 * 1024 * 1024;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;

  const configured = (process.env.FRONTEND_ORIGIN ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

  if (configured.includes(origin)) return true;
  if (DEFAULT_ORIGINS.includes(origin)) return true;

  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  }

  if (process.env.ALLOW_VERCEL_ORIGINS !== 'false') {
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'vercel.app' || parsed.hostname.endsWith('.vercel.app'))
    ) {
      return true;
    }
  }

  return false;
}

export function applyHeaders(req, res) {
  const origin = req.headers.origin;
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
  res.setHeader('Access-Control-Max-Age', '86400');

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
}

export function send(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

export function buildSessionCookie(name, value, { maxAgeSec, httpsMode, crossOrigin }) {
  const sameSite = httpsMode && crossOrigin ? 'SameSite=None' : 'SameSite=Lax';
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', sameSite];
  if (typeof maxAgeSec === 'number') {
    parts.push(`Max-Age=${maxAgeSec}`);
  }
  if (httpsMode) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildCsrfCookie(value, { maxAgeSec, httpsMode, crossOrigin }) {
  const sameSite = httpsMode && crossOrigin ? 'SameSite=None' : 'SameSite=Lax';
  const parts = [`futura_csrf=${encodeURIComponent(value)}`, 'Path=/', sameSite];
  if (typeof maxAgeSec === 'number') {
    parts.push(`Max-Age=${maxAgeSec}`);
  }
  if (httpsMode) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export async function readJson(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_JSON_BYTES) {
        throw new HttpError(413, 'Payload too large');
      }
      if (!req.body) return {};
      try {
        return JSON.parse(req.body);
      } catch {
        throw new HttpError(400, 'Invalid JSON body');
      }
    }
    if (typeof req.body === 'object') {
      const bytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (bytes > MAX_JSON_BYTES) {
        throw new HttpError(413, 'Payload too large');
      }
      return req.body;
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(new HttpError(413, 'Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new HttpError(400, 'Invalid JSON body'));
      }
    });
    req.on('error', () => reject(new HttpError(400, 'Request read error')));
  });
}

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}
