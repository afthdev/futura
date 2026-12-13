import type { WeddingPlanState } from '../types/wedding';

export interface AuthUser {
  id: string;
  username: string;
}

export type SessionCheckResult =
  | { status: 'authenticated'; user: AuthUser }
  | { status: 'unauthenticated'; hasUsers: boolean }
  | { status: 'offline' };

let memoryCsrfToken = '';

async function ensureCsrfToken(): Promise<string> {
  if (memoryCsrfToken) return memoryCsrfToken;
  const res = await fetch('/api/auth/csrf', {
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
  options: RequestInit & { mutating?: boolean } = {}
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const { mutating = false, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (mutating) {
    const token = await ensureCsrfToken();
    headers['X-CSRF-Token'] = token;
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    ...rest,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Backend JSON endpoint unavailable.');
  }

  const data = (await res.json()) as T & { error?: string };
  return { ok: res.ok, status: res.status, data };
}

export async function checkSession(): Promise<SessionCheckResult> {
  try {
    const { ok, status, data } = await apiFetch<{
      authenticated?: boolean;
      hasUsers?: boolean;
      user?: AuthUser;
      csrfToken?: string;
    }>('/api/auth/session', { method: 'GET' });

    if (ok && data.authenticated && data.user) {
      if (data.csrfToken) memoryCsrfToken = data.csrfToken;
      return { status: 'authenticated', user: data.user };
    }
    if (status === 401) {
      memoryCsrfToken = '';
      return { status: 'unauthenticated', hasUsers: Boolean(data.hasUsers) };
    }
    return { status: 'offline' };
  } catch {
    return { status: 'offline' };
  }
}

export async function loginWithPassword(username: string, password: string): Promise<AuthUser> {
  memoryCsrfToken = '';
  const { ok, data } = await apiFetch<{ user?: AuthUser; csrfToken?: string; error?: string }>(
    '/api/auth/login',
    {
      method: 'POST',
      mutating: true,
      body: JSON.stringify({ username, password }),
    }
  );
  if (!ok || !data.user) {
    throw new Error(data.error || 'Sign in failed.');
  }
  memoryCsrfToken = data.csrfToken ?? '';
  return data.user;
}

export async function registerAccount(username: string, password: string): Promise<AuthUser> {
  memoryCsrfToken = '';
  const { ok, data } = await apiFetch<{ user?: AuthUser; csrfToken?: string; error?: string }>(
    '/api/auth/register',
    {
      method: 'POST',
      mutating: true,
      body: JSON.stringify({ username, password }),
    }
  );
  if (!ok || !data.user) {
    throw new Error(data.error || 'Account creation failed.');
  }
  memoryCsrfToken = data.csrfToken ?? '';
  return data.user;
}

export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const { ok, data } = await apiFetch<{ ok?: boolean; csrfToken?: string; error?: string }>(
    '/api/auth/password',
    {
      method: 'POST',
      mutating: true,
      body: JSON.stringify({ currentPassword, newPassword }),
    }
  );
  if (!ok) {
    throw new Error(data.error || 'Could not update password.');
  }
  if (data.csrfToken) {
    memoryCsrfToken = data.csrfToken;
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', {
      method: 'POST',
      mutating: true,
      body: JSON.stringify({}),
    });
  } finally {
    memoryCsrfToken = '';
  }
}

export async function fetchServerPlan(): Promise<WeddingPlanState | null> {
  const { ok, data } = await apiFetch<{ plan: WeddingPlanState | null }>('/api/plan', {
    method: 'GET',
  });
  if (!ok) {
    throw new Error(data.error || 'Could not load wedding plan from server.');
  }
  return data.plan;
}

export async function saveServerPlan(plan: WeddingPlanState): Promise<WeddingPlanState> {
  const { ok, data } = await apiFetch<{ plan?: WeddingPlanState }>('/api/plan', {
    method: 'PUT',
    mutating: true,
    body: JSON.stringify({ plan }),
  });
  if (!ok || !data.plan) {
    throw new Error(data.error || 'Could not save wedding plan to server.');
  }
  return data.plan;
}
