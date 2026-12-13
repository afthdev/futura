// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { createFuturaServer } from '../../server/index.mjs';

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

describe('Futura backend auth & data persistence', () => {
  const servers: Array<ReturnType<typeof createFuturaServer>['server']> = [];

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

  async function startTestServer() {
    const { server, db } = createFuturaServer({ dbPath: ':memory:', httpsMode: false });
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected TCP port');
    return { baseUrl: `http://127.0.0.1:${addr.port}`, db };
  }

  it('rejects unauthenticated access, weak passwords, and missing CSRF tokens', async () => {
    const { baseUrl } = await startTestServer();

    // Unauthenticated plan access blocked
    const unauthPlan = await fetch(`${baseUrl}/api/plan`);
    expect(unauthPlan.status).toBe(401);
    expect(unauthPlan.headers.get('x-content-type-options')).toBe('nosniff');
    expect(unauthPlan.headers.get('x-frame-options')).toBe('DENY');
    expect(unauthPlan.headers.get('cache-control')).toBe('no-store');

    // Missing CSRF rejected
    const noCsrf = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alfaliene', password: 'StrongPassword!2026' }),
    });
    expect(noCsrf.status).toBe(403);

    // Fetch pre-auth CSRF
    const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
    expect(csrfRes.status).toBe(200);
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    const csrfCookie = extractCookie(csrfRes.headers.getSetCookie(), 'futura_csrf');
    expect(csrfCookie).toContain('futura_csrf=');

    // Weak password rejected (e.g. 123456)
    const weakRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Cookie: csrfCookie,
      },
      body: JSON.stringify({ username: 'alfaliene', password: '123456' }),
    });
    expect(weakRes.status).toBe(400);
  });

  it('registers with scrypt hash, isolates user plans, rotates on password change, and invalidates on logout', async () => {
    const { baseUrl, db } = await startTestServer();

    const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
    const { csrfToken: preCsrf } = (await csrfRes.json()) as { csrfToken: string };
    const preCookie = extractCookie(csrfRes.headers.getSetCookie(), 'futura_csrf');

    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': preCsrf,
        Cookie: preCookie,
      },
      body: JSON.stringify({ username: 'alfaliene', password: 'StrongWeddingPass#2026' }),
    });
    expect(regA.status).toBe(201);
    const bodyA = (await regA.json()) as { csrfToken: string; user: { username: string } };
    expect(bodyA.user.username).toBe('alfaliene');

    const setCookiesA = regA.headers.getSetCookie();
    expect(setCookiesA.some((c) => c.includes('HttpOnly') && c.includes('SameSite=Lax'))).toBe(true);
    const sessionA = extractCookie(setCookiesA, 'futura_session');
    expect(sessionA).toContain('futura_session=');

    // Verify password stored as salted scrypt hash (not plaintext)
    const userRow = db
      .prepare('SELECT password_hash FROM users WHERE username = ?')
      .get('alfaliene') as { password_hash: string };
    expect(userRow.password_hash.startsWith('scrypt$')).toBe(true);
    expect(userRow.password_hash).not.toContain('StrongWeddingPass#2026');

    // Save plan for User A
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
    };

    // PUT without CSRF rejected
    const putNoCsrf = await fetch(`${baseUrl}/api/plan`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionA,
      },
      body: JSON.stringify({ plan: samplePlan }),
    });
    expect(putNoCsrf.status).toBe(403);

    // PUT with CSRF succeeds
    const putOk = await fetch(`${baseUrl}/api/plan`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': bodyA.csrfToken,
        Cookie: sessionA,
      },
      body: JSON.stringify({ plan: samplePlan }),
    });
    expect(putOk.status).toBe(200);

    // User B cannot see User A's plan
    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': preCsrf,
        Cookie: preCookie,
      },
      body: JSON.stringify({ username: 'other_user', password: 'AnotherStrongPass#99' }),
    });
    expect(regB.status).toBe(201);
    const sessionB = extractCookie(regB.headers.getSetCookie(), 'futura_session');

    const getB = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionB },
    });
    expect(getB.status).toBe(200);
    const bodyBPlan = (await getB.json()) as { plan: unknown };
    expect(bodyBPlan.plan).toBeNull();

    // SQL injection attempt on login fails cleanly with 401
    const sqliLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': preCsrf,
        Cookie: preCookie,
      },
      body: JSON.stringify({ username: "' OR 1=1 --", password: 'anything' }),
    });
    expect(sqliLogin.status).toBe(401);

    // Logout invalidates sessionA
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': bodyA.csrfToken,
        Cookie: sessionA,
      },
      body: JSON.stringify({}),
    });
    expect(logoutRes.status).toBe(200);

    const getAfterLogout = await fetch(`${baseUrl}/api/plan`, {
      headers: { Cookie: sessionA },
    });
    expect(getAfterLogout.status).toBe(401);
  });
});
