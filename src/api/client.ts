import type { WeddingPlanState } from '../types/wedding';

export class UnauthorizedError extends Error {
  readonly status = 401;
  constructor(message = 'Session expired. Please sign in again.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface AuthCapabilities {
  googleEnabled: boolean;
}

export type SessionCheckResult =
  | { status: 'authenticated'; user: AuthUser }
  | { status: 'unauthenticated' }
  | { status: 'offline' };

const API_BASE =
  import.meta.env.MODE === 'test'
    ? ''
    : (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

let memoryCsrfToken = '';

export function isBackendConfigured(): boolean {
  return Boolean(API_BASE);
}

function apiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

function normalizeAuthUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !candidate.id) return null;
  const email = typeof candidate.email === 'string' ? candidate.email : '';
  const name =
    typeof candidate.name === 'string' && candidate.name.trim()
      ? candidate.name.trim()
      : email.split('@')[0] || 'Account';
  const image = typeof candidate.image === 'string' ? candidate.image : null;
  return { id: candidate.id, name, email, image };
}

function extractApiError(data: unknown, fallback: string): string {
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message.trim();
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error.trim();
  }
  return fallback;
}

async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (memoryCsrfToken && !forceRefresh) return memoryCsrfToken;
  const res = await fetch(apiUrl('/api/csrf'), {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Could not obtain security token.');
  }
  const data = (await res.json()) as { csrfToken?: string };
  memoryCsrfToken = data.csrfToken ?? '';
  return memoryCsrfToken;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { requireCsrf?: boolean; json?: boolean } = {}
): Promise<{ ok: boolean; status: number; data: T & { error?: string; message?: string } }> {
  const { requireCsrf = false, json = false, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (json || requireCsrf) {
    headers['Content-Type'] = 'application/json';
  }
  if (requireCsrf) {
    const token = await ensureCsrfToken();
    headers['X-CSRF-Token'] = token;
  }

  const res = await fetch(apiUrl(path), {
    ...rest,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Backend JSON endpoint unavailable.');
  }

  const data = (await res.json()) as T & { error?: string; message?: string };
  return { ok: res.ok, status: res.status, data };
}

export async function fetchAuthCapabilities(): Promise<AuthCapabilities> {
  try {
    const { ok, data } = await apiFetch<{ auth?: { googleEnabled?: boolean } }>('/api/health', {
      method: 'GET',
    });
    if (ok) {
      return { googleEnabled: Boolean(data?.auth?.googleEnabled) };
    }
    return { googleEnabled: false };
  } catch {
    return { googleEnabled: false };
  }
}

export async function checkSession(): Promise<SessionCheckResult> {
  try {
    const { ok, status, data } = await apiFetch<{
      session?: unknown;
      user?: unknown;
    } | null>('/api/auth/get-session', { method: 'GET' });

    if (ok && data && typeof data === 'object') {
      const user = normalizeAuthUser(data.user);
      if (user) {
        return { status: 'authenticated', user };
      }
      memoryCsrfToken = '';
      return { status: 'unauthenticated' };
    }
    if (ok && data === null) {
      memoryCsrfToken = '';
      return { status: 'unauthenticated' };
    }
    if (status === 401) {
      memoryCsrfToken = '';
      return { status: 'unauthenticated' };
    }
    return { status: 'offline' };
  } catch {
    return { status: 'offline' };
  }
}

export async function registerWithEmail(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  memoryCsrfToken = '';
  const { ok, data } = await apiFetch<{ user?: unknown }>('/api/auth/sign-up/email', {
    method: 'POST',
    json: true,
    body: JSON.stringify({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
    }),
  });
  const user = normalizeAuthUser(data?.user);
  if (!ok || !user) {
    throw new Error(extractApiError(data, 'Could not create account. Please try again.'));
  }
  return user;
}

export async function loginWithEmail(email: string, password: string): Promise<AuthUser> {
  memoryCsrfToken = '';
  const { ok, data } = await apiFetch<{ user?: unknown }>('/api/auth/sign-in/email', {
    method: 'POST',
    json: true,
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });
  const user = normalizeAuthUser(data?.user);
  if (!ok || !user) {
    throw new Error(extractApiError(data, 'Invalid email or password.'));
  }
  return user;
}

function isSafeOAuthRedirect(url: string): boolean {
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'accounts.google.com';
  } catch {
    return false;
  }
}

export async function startGoogleAuth(callbackURL = '/'): Promise<void> {
  const safeCallback = callbackURL.startsWith('/') && !callbackURL.startsWith('//') ? callbackURL : '/';
  const { ok, data } = await apiFetch<{ url?: string; redirect?: boolean }>(
    '/api/auth/sign-in/social',
    {
      method: 'POST',
      json: true,
      body: JSON.stringify({
        provider: 'google',
        callbackURL: safeCallback,
      }),
    }
  );
  if (!ok || typeof data?.url !== 'string' || !isSafeOAuthRedirect(data.url)) {
    throw new Error(
      extractApiError(data, 'Google sign-in is currently unavailable. Please try again.')
    );
  }
  window.location.assign(data.url);
}

export async function logoutSession(): Promise<void> {
  try {
    // Invalidate all active sessions for the account before clearing the current cookie.
    await apiFetch('/api/auth/revoke-sessions', {
      method: 'POST',
      json: true,
      body: JSON.stringify({}),
    }).catch(() => {});

    await apiFetch('/api/auth/sign-out', {
      method: 'POST',
      json: true,
      body: JSON.stringify({}),
    });
  } finally {
    memoryCsrfToken = '';
  }
}

export async function fetchServerPlan(): Promise<WeddingPlanState | null> {
  const { ok, status, data } = await apiFetch<{ plan: WeddingPlanState | null }>('/api/plan', {
    method: 'GET',
  });
  if (status === 401) {
    memoryCsrfToken = '';
    throw new UnauthorizedError();
  }
  if (!ok) {
    throw new Error(extractApiError(data, 'Could not load wedding plan from server.'));
  }
  return data.plan;
}

export async function saveServerPlan(
  plan: WeddingPlanState,
  options?: { keepalive?: boolean }
): Promise<WeddingPlanState> {
  const keepalive = Boolean(options?.keepalive);
  let result = await apiFetch<{ plan?: WeddingPlanState }>('/api/plan', {
    method: 'PUT',
    requireCsrf: true,
    keepalive,
    body: JSON.stringify({ plan }),
  });

  if (result.status === 401) {
    memoryCsrfToken = '';
    throw new UnauthorizedError();
  }

  if (result.status === 403) {
    await ensureCsrfToken(true);
    result = await apiFetch<{ plan?: WeddingPlanState }>('/api/plan', {
      method: 'PUT',
      requireCsrf: true,
      keepalive,
      body: JSON.stringify({ plan }),
    });
    if (result.status === 401) {
      memoryCsrfToken = '';
      throw new UnauthorizedError();
    }
  }

  if (!result.ok || !result.data.plan) {
    throw new Error(extractApiError(result.data, 'Could not save wedding plan to server.'));
  }
  return result.data.plan;
}
