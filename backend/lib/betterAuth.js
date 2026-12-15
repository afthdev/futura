import { randomBytes } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { getPgPool, hasPostgresConfig } from './db.js';
import { isAllowedOrigin } from './http.js';
import { createUpstashSecondaryStorage, hasUpstashConfig } from './upstash.js';

let ephemeralDevSecret = null;

function resolveAuthSecret(explicitSecret) {
  if (typeof explicitSecret === 'string' && explicitSecret.trim().length >= 32) {
    return explicitSecret.trim();
  }

  const fromEnv = (process.env.BETTER_AUTH_SECRET ?? '').trim();
  if (fromEnv.length >= 32) {
    return fromEnv;
  }

  const isProd = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';
  if (isProd) {
    throw new Error(
      'BETTER_AUTH_SECRET must be set to a random string of at least 32 characters in production.'
    );
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = randomBytes(32).toString('hex');
    console.warn(
      'BETTER_AUTH_SECRET is not set; using an ephemeral instance-isolated secret for local/test mode.'
    );
  }
  return ephemeralDevSecret;
}

export function resolveGoogleOAuthConfig(override) {
  const clientId = (override?.clientId ?? process.env.GOOGLE_CLIENT_ID ?? '').trim();
  const clientSecret = (override?.clientSecret ?? process.env.GOOGLE_CLIENT_SECRET ?? '').trim();
  if (clientId && clientSecret) {
    return { clientId, clientSecret };
  }
  return null;
}

export function isGoogleAuthEnabled(override) {
  return Boolean(resolveGoogleOAuthConfig(override));
}

function resolveTrustedOrigins(extraOrigins = []) {
  const configured = (process.env.FRONTEND_ORIGIN ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);

  const base = (process.env.BETTER_AUTH_URL ?? '').trim();

  const staticOrigins = [
    ...configured,
    ...(base ? [base] : []),
    ...extraOrigins,
    'http://localhost:5176',
    'http://127.0.0.1:5176',
    'http://localhost:4176',
    'http://127.0.0.1:4176',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:4000',
    'http://localhost:4000',
  ];

  return async (request) => {
    const origins = [...staticOrigins];
    const origin = request?.headers?.get('origin');
    if (origin && isAllowedOrigin(origin)) {
      origins.push(origin);
    }
    return origins;
  };
}

export function createBetterAuth({
  database,
  mode,
  secret,
  baseURL = (process.env.BETTER_AUTH_URL ?? '').trim() || undefined,
  httpsMode,
  google,
  useUpstashSecondary,
  rateLimitEnabled = true,
  trustedOrigins: extraTrustedOrigins = [],
} = {}) {
  const resolvedHttps =
    typeof httpsMode === 'boolean'
      ? httpsMode
      : Boolean(process.env.VERCEL || process.env.FUTURA_HTTPS === '1');

  const resolvedDatabase =
    database ??
    (mode === 'memory' || (!mode && !hasPostgresConfig())
      ? memoryAdapter({
          user: [],
          session: [],
          account: [],
          verification: [],
        })
      : getPgPool());

  const enableSecondary =
    typeof useUpstashSecondary === 'boolean'
      ? useUpstashSecondary
      : mode !== 'memory' && hasUpstashConfig();

  const secondaryStorage = enableSecondary ? createUpstashSecondaryStorage() : undefined;
  const googleConfig = resolveGoogleOAuthConfig(google);

  // TODO(security): Enable email verification, MFA (twoFactor plugin), and leaked-password
  // detection (haveIBeenPwned plugin) once a transactional email provider is connected.
  return betterAuth({
    basePath: '/api/auth',
    ...(baseURL ? { baseURL } : {}),
    secret: resolveAuthSecret(secret),
    database: resolvedDatabase,
    ...(secondaryStorage ? { secondaryStorage } : {}),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    ...(googleConfig
      ? {
          socialProviders: {
            google: {
              clientId: googleConfig.clientId,
              clientSecret: googleConfig.clientSecret,
              prompt: 'select_account',
            },
          },
        }
      : {}),
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh daily
      // Keep cookieCache disabled so revoked sessions are rejected immediately on every request
      // (when Upstash Redis is connected, secondaryStorage serves session lookups from Redis).
      cookieCache: {
        enabled: false,
      },
    },
    rateLimit: {
      enabled: rateLimitEnabled,
      window: 60,
      max: 60,
      storage: secondaryStorage ? 'secondary-storage' : 'memory',
    },
    trustedOrigins: resolveTrustedOrigins(extraTrustedOrigins),
    advanced: {
      useSecureCookies: resolvedHttps,
      cookiePrefix: 'futura_auth',
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: resolvedHttps,
        path: '/',
      },
    },
  });
}
