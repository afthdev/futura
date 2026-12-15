// @vitest-environment node
import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createHandler } from '../../backend/lib/handler.js';
import { createStore } from '../../backend/lib/store.js';

function extractCookie(setCookieHeaders: string[], name: string): string {
  for (const header of setCookieHeaders) {
    const first = header.split(';')[0] ?? '';
    const eq = first.indexOf('=');
    if (eq > 0 && first.slice(0, eq).trim() === name) {
      return first;
    }
  }
  return '';
}

function extractCookiesHeader(setCookieHeaders: string[]): string {
  return setCookieHeaders
    .map((h) => (h.split(';')[0] ?? '').trim())
    .filter(Boolean)
    .join('; ');
}

function makeSamplePlan(partner1Name: string, guestName: string) {
  return {
    version: 1,
    onboarded: true,
    profile: {
      partner1Name,
      partner2Name: 'Partner',
      weddingDate: '2031-04-24',
      weddingTime: '10:00',
      location: 'Jakarta',
      venueName: '',
      currency: 'IDR',
      totalBudget: 150_000_000,
      sceneTheme: 'sunset-beach',
      appearance: {
        partner1Hair: 'ebony',
        partner1Outfit: 'slate-suit',
        partner2Hair: 'chestnut',
        partner2Outfit: 'pearl-gown',
      },
    },
    checklist: [],
    vendors: [],
    expenses: [],
    events: [],
    guests: [
      {
        id: 'g1',
        name: guestName,
        inviteName: `${guestName} & Partner`,
        tag: 'Bride Friend',
        saveTheDateSent: true,
        inviteSent: true,
        rsvp: 'attending',
        templateType: 'friends',
      },
    ],
  };
}

describe('Futura multi-user Vercel-ready backend (Better Auth + Postgres/memory store)', () => {
  const servers: http.Server[] = [];

  afterEach(async () => {
    await Promise.all(
      servers.splice(0).map(
        (srv) =>
          new Promise<void>((resolve) => {
            srv.close(() => resolve());
          })
      )
    );
  });

  async function startTestServer(options?: {
    requirePersistentOnVercel?: boolean;
    google?: { clientId: string; clientSecret: string };
  }) {
    const store = createStore({ dataFile: ':memory:', mode: 'memory', useUpstashRateLimit: false });
    const handler = createHandler({
      store,
      httpsMode: false,
      google: options?.google,
      requirePersistentOnVercel: options?.requirePersistentOnVercel ?? false,
    });
    const server = http.createServer(handler);
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected TCP port');
    return { baseUrl: `http://127.0.0.1:${addr.port}`, store };
  }

  it('supports registration, login, multi-user plan isolation, CSRF on PUT /api/plan, and logout revocation', async () => {
    const { baseUrl } = await startTestServer();

    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(health.headers.get('x-content-type-options')).toBe('nosniff');
    expect(health.headers.get('x-frame-options')).toBe('DENY');
    expect(health.headers.get('cache-control')).toBe('no-store');
    expect(await health.json()).toEqual({
      ok: true,
      storage: 'memory',
      rateLimitStorage: 'memory',
      auth: { googleEnabled: false },
    });

    const authOk = await fetch(`${baseUrl}/api/auth/ok`);
    expect(authOk.status).toBe(200);

    // Also verify Vercel rewrite subpath restoration (/api/auth?__authPath=ok)
    const authOkRewritten = await fetch(`${baseUrl}/api/auth?__authPath=ok`);
    expect(authOkRewritten.status).toBe(200);
    expect(await authOkRewritten.json()).toEqual({ ok: true });

    // Unauthenticated plan blocked
    const unauthPlan = await fetch(`${baseUrl}/api/plan`);
    expect(unauthPlan.status).toBe(401);

    // Weak password rejected on registration
    const weakSignup = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: 'Iqie',
        email: 'iqie@example.com',
        password: 'short',
      }),
    });
    expect(weakSignup.status).toBe(400);

    // Register User A
    const signupA = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: 'Iqie & Ica',
        email: 'iqie@example.com',
        password: 'StrongWeddingPassphrase!2031',
      }),
    });
    expect(signupA.status).toBe(200);
    const bodyA = (await signupA.json()) as { user: { id: string; name: string; email: string } };
    expect(bodyA.user.name).toBe('Iqie & Ica');
    expect(bodyA.user.email).toBe('iqie@example.com');

    const setCookiesA = signupA.headers.getSetCookie();
    expect(setCookiesA.some((c) => c.includes('HttpOnly') && c.toLowerCase().includes('samesite=lax'))).toBe(
      true
    );
    const sessionCookiesA = extractCookiesHeader(setCookiesA);
    expect(sessionCookiesA).toContain('futura_auth.session_token=');

    // Verify GET /api/auth/get-session returns User A
    const sessionResA = await fetch(`${baseUrl}/api/auth/get-session`, {
      headers: { Cookie: sessionCookiesA },
    });
    expect(sessionResA.status).toBe(200);
    const sessionDataA = (await sessionResA.json()) as { user: { id: string } };
    expect(sessionDataA.user.id).toBe(bodyA.user.id);

    // PUT /api/plan without CSRF rejected
    const putNoCsrf = await fetch(`${baseUrl}/api/plan`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookiesA },
      body: JSON.stringify({ plan: makeSamplePlan('Iqie', 'Bima') }),
    });
    expect(putNoCsrf.status).toBe(403);

    // Obtain double-submit CSRF token and save User A's plan
    const csrfRes = await fetch(`${baseUrl}/api/csrf`);
    expect(csrfRes.status).toBe(200);
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    const csrfCookie = extractCookie(csrfRes.headers.getSetCookie(), 'futura_csrf');
    expect(csrfCookie).toContain('futura_csrf=');

    const putOkA = await fetch(`${baseUrl}/api/plan`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: `${sessionCookiesA}; ${csrfCookie}`,
      },
      body: JSON.stringify({ plan: makeSamplePlan('Iqie', 'Bima') }),
    });
    expect(putOkA.status).toBe(200);

    // Register User B and verify complete plan isolation
    const signupB = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: 'Rina & Adi',
        email: 'rina@example.com',
        password: 'AnotherStrongPassphrase!2032',
      }),
    });
    expect(signupB.status).toBe(200);
    const sessionCookiesB = extractCookiesHeader(signupB.headers.getSetCookie());

    const getPlanB = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionCookiesB },
    });
    expect(getPlanB.status).toBe(200);
    const loadedB = (await getPlanB.json()) as { plan: unknown };
    expect(loadedB.plan).toBeNull();

    // User A still sees User A's plan
    const getPlanA = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionCookiesA },
    });
    expect(getPlanA.status).toBe(200);
    const loadedA = (await getPlanA.json()) as { plan: { guests: Array<{ name: string }> } };
    expect(loadedA.plan.guests[0].name).toBe('Bima');

    // Wrong password rejected on sign-in
    const badLogin = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        email: 'iqie@example.com',
        password: 'WrongPassword123!',
      }),
    });
    expect(badLogin.status).toBe(401);

    // Revoke sessions & sign out invalidates User A's session
    const revokeRes = await fetch(`${baseUrl}/api/auth/revoke-sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
        Cookie: sessionCookiesA,
      },
      body: JSON.stringify({}),
    });
    expect(revokeRes.status).toBe(200);

    const signOutRes = await fetch(`${baseUrl}/api/auth/sign-out`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
        Cookie: sessionCookiesA,
      },
      body: JSON.stringify({}),
    });
    expect(signOutRes.status).toBe(200);

    const afterLogout = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionCookiesA },
    });
    expect(afterLogout.status).toBe(401);
  });

  it('initiates Google OAuth flow when Google credentials are configured', async () => {
    const { baseUrl } = await startTestServer({
      google: {
        clientId: 'test-google-client-id.apps.googleusercontent.com',
        clientSecret: 'test-google-client-secret',
      },
    });

    const health = await fetch(`${baseUrl}/api/health`);
    expect(await health.json()).toMatchObject({
      ok: true,
      auth: { googleEnabled: true },
    });

    const socialRes = await fetch(`${baseUrl}/api/auth/sign-in/social`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        provider: 'google',
        callbackURL: '/',
      }),
    });
    expect(socialRes.status).toBe(200);
    const payload = (await socialRes.json()) as { url: string; redirect: boolean };
    expect(payload.redirect).toBe(true);
    expect(payload.url).toMatch(/^https:\/\/accounts\.google\.com\/o\/oauth2\//);
    expect(payload.url).toContain('test-google-client-id.apps.googleusercontent.com');
  });

  it('refuses auth and writes with 503 on Vercel when Postgres is not configured', async () => {
    const { baseUrl } = await startTestServer({ requirePersistentOnVercel: true });

    const signupRes = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        name: 'Iqie',
        email: 'iqie@example.com',
        password: 'StrongWeddingPassphrase!2031',
      }),
    });
    expect(signupRes.status).toBe(503);
  });
});
