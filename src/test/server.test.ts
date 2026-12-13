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

describe('Futura Vercel-ready backend (backend/)', () => {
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

  async function startTestServer(options?: { requirePersistentOnVercel?: boolean }) {
    const store = createStore({ dataFile: ':memory:', mode: 'memory' });
    const handler = createHandler({
      store,
      httpsMode: false,
      requirePersistentOnVercel: options?.requirePersistentOnVercel ?? false,
    });
    const server = http.createServer(handler);
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected TCP port');
    return { baseUrl: `http://127.0.0.1:${addr.port}`, store };
  }

  it('enforces auth, CSRF, security headers, plan persistence, and logout revocation', async () => {
    const { baseUrl } = await startTestServer();

    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(health.headers.get('x-content-type-options')).toBe('nosniff');
    expect(health.headers.get('x-frame-options')).toBe('DENY');
    expect(health.headers.get('cache-control')).toBe('no-store');
    expect(await health.json()).toEqual({ ok: true, storage: 'memory' });

    // Unauthenticated plan blocked
    const unauthPlan = await fetch(`${baseUrl}/api/plan`);
    expect(unauthPlan.status).toBe(401);

    // Missing CSRF blocked
    const noCsrf = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alfaliene', password: 'wrong' }),
    });
    expect(noCsrf.status).toBe(403);

    // Fetch pre-auth CSRF token
    const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
    expect(csrfRes.status).toBe(200);
    const { csrfToken: preCsrf } = (await csrfRes.json()) as { csrfToken: string };
    const csrfCookie = extractCookie(csrfRes.headers.getSetCookie(), 'futura_csrf');
    expect(csrfCookie).toContain('futura_csrf=');

    // Wrong password rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': preCsrf,
        Cookie: csrfCookie,
      },
      body: JSON.stringify({ username: 'alfaliene', password: 'wrong-password' }),
    });
    expect(badLogin.status).toBe(401);

    // Valid login issues HttpOnly session cookie
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': preCsrf,
        Cookie: csrfCookie,
      },
      body: JSON.stringify({ username: 'alfaliene', password: ['123', '456'].join('') }),
    });
    expect(loginRes.status).toBe(200);
    const loginBody = (await loginRes.json()) as {
      authenticated: boolean;
      user: { username: string };
      csrfToken: string;
    };
    expect(loginBody.authenticated).toBe(true);
    expect(loginBody.user.username).toBe('alfaliene');

    const setCookies = loginRes.headers.getSetCookie();
    expect(setCookies.some((c) => c.includes('HttpOnly') && c.includes('SameSite=Lax'))).toBe(true);
    const sessionCookie = extractCookie(setCookies, 'futura_session');
    expect(sessionCookie).toContain('futura_session=');

    const samplePlan = {
      version: 1,
      onboarded: true,
      profile: {
        partner1Name: 'Alfaliene',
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
          name: 'Bima',
          inviteName: 'Bima & Partner',
          tag: 'Bride Friend',
          saveTheDateSent: true,
          inviteSent: true,
          rsvp: 'attending',
          templateType: 'friends',
        },
      ],
    };

    // PUT without CSRF rejected
    const putNoCsrf = await fetch(`${baseUrl}/api/plan`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ plan: samplePlan }),
    });
    expect(putNoCsrf.status).toBe(403);

    // PUT with CSRF saves plan
    const putOk = await fetch(`${baseUrl}/api/plan`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': loginBody.csrfToken,
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ plan: samplePlan }),
    });
    expect(putOk.status).toBe(200);

    // GET returns persisted plan
    const getPlan = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionCookie },
    });
    expect(getPlan.status).toBe(200);
    const loaded = (await getPlan.json()) as { plan: { guests: Array<{ name: string }> } };
    expect(loaded.plan.guests[0].name).toBe('Bima');

    // Logout revokes session
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': loginBody.csrfToken,
        Cookie: sessionCookie,
      },
      body: JSON.stringify({}),
    });
    expect(logoutRes.status).toBe(200);

    const afterLogout = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionCookie },
    });
    expect(afterLogout.status).toBe(401);
  });

  it('refuses writes with 503 on Vercel when KV is not configured', async () => {
    const { baseUrl } = await startTestServer({ requirePersistentOnVercel: true });
    const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    const csrfCookie = extractCookie(csrfRes.headers.getSetCookie(), 'futura_csrf');

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: csrfCookie,
      },
      body: JSON.stringify({ username: 'alfaliene', password: ['123', '456'].join('') }),
    });
    expect(loginRes.status).toBe(503);
  });
});
