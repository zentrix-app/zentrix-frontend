import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest, type NextResponse } from 'next/server';
import { GET, POST } from '@/app/api/auth/[...path]/route';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import { executeSingleFlightRefresh, requestLogout } from '@/lib/services/refresh';
import { proxy } from '@/proxy';

const APP = 'http://localhost:3000';
const realFetch = globalThis.fetch;
const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const access = (ttl: number) => {
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const claims = { user_id: 7, tenant_id: 't', role: 'F1', token_type: 'access', exp };
  return `${b64url({ alg: 'RS256' })}.${b64url(claims)}.sig`;
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function gate() {
  const { promise, resolve } = Promise.withResolvers<void>();
  return { open: resolve, passed: promise };
}

/** auth-svc whose refresh and profile answers wait until the test lets them go. */
function backend(waits: { refresh?: Promise<void>; profile?: Promise<void> } = {}) {
  const revoked: string[] = [];
  globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
    const path = String(url);
    const token = init?.body ? (JSON.parse(String(init.body)).refresh_token as string) : '';
    if (path.endsWith('/logout')) {
      revoked.push(token);
      return reply({});
    }
    if (path.endsWith('/token/refresh')) {
      await waits.refresh;
      return reply({ data: { access_token: access(3600), refresh_token: `${token}+` } });
    }
    await waits.profile;
    return reply({ data: { id: 7, email: 'a@b.c' } });
  }) as unknown as typeof fetch;
  return revoked;
}

const request = (path: string, refresh: string, method = 'GET', ttl = -10) =>
  new NextRequest(`${APP}${path}`, {
    method,
    headers: {
      origin: APP,
      cookie: `${AUTH_COOKIES.ACCESS_TOKEN}=${access(ttl)}; ${AUTH_COOKIES.REFRESH_TOKEN}=${refresh}`
    }
  });
const at = (action: string) => ({ params: Promise.resolve({ path: [action] }) });
const logout = (token: string) => POST(request('/api/auth/logout', token, 'POST'), at('logout'));
const refresh = (token: string) => POST(request('/api/auth/refresh', token, 'POST'), at('refresh'));
const me = (token: string, ttl = -10) => GET(request('/api/auth/me', token, 'GET', ttl), at('me'));

const freshCookies = (res: NextResponse) =>
  Object.values(AUTH_COOKIES).filter((name) => res.cookies.get(name)?.value);

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('GET /api/auth/me', () => {
  it('writes only the profile cookie, never the token cookies of its own request', async () => {
    backend();
    const res = await me('me-old', 3600);
    expect(res.status).toBe(200);
    expect(res.cookies.getAll().map((c) => c.name)).toEqual([AUTH_COOKIES.USER_PROFILE]);
  });
});

describe('GET /api/auth/me after the broker changed the role', () => {
  // `access` always issues F1
  it.each([
    ['F1', 200, []],
    ['F0', 200, Object.values(AUTH_COOKIES)],
    ['F0', 503, [AUTH_COOKIES.USER_PROFILE]]
  ])('role %s with refresh status %d', async (role, refreshStatus, cookies) => {
    let refreshes = 0;
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      if (!String(url).endsWith('/token/refresh')) return reply({ data: { id: 7, role } });
      refreshes++;
      return reply(
        { data: { access_token: access(3600), refresh_token: 'rotated' } },
        refreshStatus
      );
    }) as unknown as typeof fetch;

    const res = await me(`role-${role}-${refreshStatus}`, 3600);

    expect(res.status).toBe(200);
    expect((await res.json()).data.user.tier).toBe(role);
    // The new token still says F1 here, and that must not start another refresh
    expect(refreshes).toBe(role === 'F1' ? 0 : 1);
    expect(freshCookies(res).toSorted()).toEqual(
      (cookies.length ? [...cookies] : [AUTH_COOKIES.USER_PROFILE]).toSorted()
    );
  });
});

describe('sign-out during a running refresh', () => {
  const senders: [string, (token: string) => Promise<NextResponse>][] = [
    ['refresh-route', refresh],
    ['me-route', me],
    ['api-call', (token) => proxy(request('/api/wallet/balances', token))],
    ['page', (token) => proxy(request('/dashboard/wallet', token))]
  ];

  it.each(senders)('%s sets no fresh cookies', async (name, send) => {
    const wait = gate();
    const revoked = backend({ refresh: wait.passed });
    const running = send(name);
    await Bun.sleep(5);
    expect((await logout(name)).cookies.get(AUTH_COOKIES.REFRESH_TOKEN)?.maxAge).toBe(0);
    wait.open();
    expect(freshCookies(await running)).toEqual([]);
    expect(revoked).toEqual([name, `${name}+`]);
  });

  it.each([-10, 3600])(
    '/me sets no cookies when it was loading the profile (ttl %d)',
    async (ttl) => {
      const wait = gate();
      backend({ profile: wait.passed });
      const running = me(`profile${ttl}`, ttl);
      await Bun.sleep(10);
      await logout(`profile${ttl}`);
      wait.open();
      const res = await running;
      expect(res.status).toBe(401);
      expect(freshCookies(res)).toEqual([]);
    }
  );
});

describe('after sign-out', () => {
  it.each([
    ['share', 'share'],
    ['chain', 'chain+']
  ])('the pair shared for %s is not handed out after signing out with %s', async (first, used) => {
    const revoked = backend();
    expect((await refresh(first)).status).toBe(200);
    await logout(used);
    expect((await refresh(first)).status).toBe(401);
    expect((await refresh(`${first}+`)).status).toBe(401);
    expect(revoked.toSorted()).toEqual([first, `${first}+`]);
  });

  it('cookies that arrive late no longer open pages or API calls', async () => {
    backend();
    expect((await refresh('late')).status).toBe(200);
    await logout('late');
    const page = await proxy(request('/dashboard/wallet', 'late+', 'GET', 3600));
    expect(page.headers.get('location')).toContain('/auth/sign-in');
    const api = await proxy(request('/api/wallet/balances', 'late+', 'GET', 3600));
    expect(api.status).toBe(401);
    expect((await me('late+', 3600)).status).toBe(401);
    const other = await proxy(request('/dashboard/wallet', 'someone-else', 'GET', 3600));
    expect(other.status).toBe(200);
  });
});

describe('browser sign-out', () => {
  it('waits for a running refresh and starts no new one', async () => {
    const wait = gate();
    const calls: string[] = [];
    globalThis.fetch = mock(async (url: string) => {
      calls.push(url);
      if (url.endsWith('/refresh')) await wait.passed;
      return reply({});
    }) as unknown as typeof fetch;
    const refreshing = executeSingleFlightRefresh();
    const leaving = requestLogout();
    expect(await executeSingleFlightRefresh()).toBe(false);
    expect(calls).toEqual(['/api/auth/refresh']);
    wait.open();
    await Promise.all([refreshing, leaving]);
    expect(calls).toEqual(['/api/auth/refresh', '/api/auth/logout']);
    expect(await executeSingleFlightRefresh()).toBe(true);
  });
});
