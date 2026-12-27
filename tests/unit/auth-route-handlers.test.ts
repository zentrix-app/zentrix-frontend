import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/auth/[...path]/route';
import { AUTH_COOKIES } from '@/lib/auth/constants';

const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const fakeJwt = (claims: Record<string, unknown>) =>
  `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url(claims)}.sig`;
const now = () => Math.floor(Date.now() / 1000);

const access = fakeJwt({ user_id: 7, role: 'F1', token_type: 'access', exp: now() + 3600 });
const expiredAccess = fakeJwt({ user_id: 7, role: 'F1', token_type: 'access', exp: now() - 10 });
const refresh = fakeJwt({ user_id: 7, role: 'F1', token_type: 'refresh', exp: now() + 86400 });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function setFetch(fn: (url: string | URL | Request, init?: RequestInit) => Promise<Response>) {
  const m = mock(fn);
  globalThis.fetch = m as unknown as typeof fetch;
  return m;
}

const post = (path: string[], body?: unknown, cookies?: string) =>
  POST(
    new NextRequest(`http://localhost:3000/api/auth/${path.join('/')}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        origin: 'http://localhost:3000',
        ...(cookies ? { cookie: cookies } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    }),
    { params: Promise.resolve({ path }) }
  );

const get = (path: string[], cookies?: string) =>
  GET(
    new NextRequest(`http://localhost:3000/api/auth/${path.join('/')}`, {
      headers: cookies ? { cookie: cookies } : {}
    }),
    { params: Promise.resolve({ path }) }
  );

describe('auth route characterization', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('login clears cookies and returns 501', async () => {
    const res = await post(['login'], {});
    expect(res.status).toBe(501);
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.maxAge).toBe(0);
    expect(res.cookies.get(AUTH_COOKIES.USER_PROFILE)?.maxAge).toBe(0);
  });

  it('sso authorize requires redirect_uri', async () => {
    const res = await post(['sso', 'authorize'], {});
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toBe('redirect_uri is required');
  });

  it('sso authorize accepts localhost absolute URI and forwards only known fields', async () => {
    const f = setFetch(async () => json({ data: { redirect_url: 'x' } }));
    const res = await post(['sso', 'authorize'], {
      redirect_uri: 'http://localhost:9/cb',
      tenant_code: ' acme ',
      unknown_field: 'x'
    });
    expect(res.status).toBe(200);
    expect(JSON.parse(String((f.mock.calls[0]![1] as RequestInit).body))).toEqual({
      tenant_code: 'acme',
      redirect_uri: 'http://localhost:9/cb'
    });
  });

  it('sso authorize rejects protocol-relative and backslash URIs', async () => {
    for (const uri of ['//evil.com', '/\\evil.com']) {
      const res = await post(['sso', 'authorize'], { redirect_uri: uri });
      expect(res.status).toBe(400);
    }
  });

  it('sso authorize propagates upstream failure as SSO_FAILED', async () => {
    setFetch(async () => json({ message: 'nope' }, 403));
    const res = await post(['sso', 'authorize'], { redirect_uri: '/a' });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe('SSO_FAILED');
    expect(body.error.message).toBe('nope');
  });

  it('sso callback requires code, state and login_ticket', async () => {
    const res = await post(['sso', 'callback'], { code: 'c' });
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toBe('code, state and login_ticket are required');
  });

  it('sso callback clears cookies on upstream failure', async () => {
    setFetch(async () => json({}, 401));
    const res = await post(['sso', 'callback'], { code: 'c', state: 's', login_ticket: 't' });
    expect(res.status).toBe(401);
    expect((await res.json()).error.message).toBe('SSO token exchange failed');
    expect(res.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)?.maxAge).toBe(0);
  });

  it('sso callback returns 502 and clears cookies when tokens are missing', async () => {
    setFetch(async () => json({ data: { access_token: access } }));
    const res = await post(['sso', 'callback'], { code: 'c', state: 's', login_ticket: 't' });
    expect(res.status).toBe(502);
    expect((await res.json()).error.code).toBe('AUTH_FAILED');
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.maxAge).toBe(0);
  });

  it('sso callback sets all three session cookies with lax/httpOnly flags', async () => {
    setFetch(async (url) =>
      String(url).endsWith('/me')
        ? json({ data: { email: 'a@b.c', role: 'F1' } })
        : json({ data: { access_token: access, refresh_token: refresh, email: 'z@z.z' } })
    );
    const res = await post(['sso', 'callback'], { code: 'c', state: 's', login_ticket: 't' });
    expect(res.status).toBe(200);
    for (const name of Object.values(AUTH_COOKIES)) {
      const c = res.cookies.get(name);
      expect(c?.httpOnly).toBe(true);
      expect(c?.sameSite).toBe('lax');
      expect(c?.path).toBe('/');
      expect(c?.maxAge).toBeGreaterThan(0);
    }
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.maxAge).toBeLessThanOrEqual(3600);
    expect(res.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)?.maxAge).toBeLessThanOrEqual(86400);
  });

  it('logout without refresh cookie skips backend and clears cookies', async () => {
    const f = setFetch(async () => json({}));
    const res = await post(['logout']);
    expect(res.status).toBe(200);
    expect(f).not.toHaveBeenCalled();
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.maxAge).toBe(0);
  });

  it('logout still succeeds when backend revoke throws', async () => {
    setFetch(async () => {
      throw new Error('down');
    });
    const res = await post(['logout'], undefined, `${AUTH_COOKIES.REFRESH_TOKEN}=signed-out`);
    expect(res.status).toBe(200);
    expect((await res.json()).data.message).toBe('Đăng xuất thành công');
  });

  it('refresh returns 502 when upstream payload lacks tokens', async () => {
    setFetch(async () => json({ data: {} }));
    const res = await post(['refresh'], undefined, `${AUTH_COOKIES.REFRESH_TOKEN}=${refresh}`);
    expect(res.status).toBe(502);
    expect(res.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)?.maxAge).toBe(0);
  });

  it('POST maps thrown errors to 500 INTERNAL_SERVER_ERROR', async () => {
    setFetch(async () => {
      throw new Error('boom');
    });
    const res = await post(['sso', 'authorize'], { redirect_uri: '/a' });
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe('INTERNAL_SERVER_ERROR');
  });

  it('POST unknown sso sub-action returns 404 with path in message', async () => {
    const res = await post(['sso', 'zzz'], {});
    expect(res.status).toBe(404);
    expect((await res.json()).error.message).toBe('Endpoint not found: /api/auth/sso/zzz');
  });

  it('GET me with expired access and no refresh token clears cookies', async () => {
    const res = await get(['me'], `${AUTH_COOKIES.ACCESS_TOKEN}=${expiredAccess}`);
    expect(res.status).toBe(401);
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.maxAge).toBe(0);
  });

  it('GET me with expired access and refused refresh keeps cookies a parallel request may have replaced', async () => {
    setFetch(async () => json({}, 401));
    const res = await get(
      ['me'],
      `${AUTH_COOKIES.ACCESS_TOKEN}=${expiredAccess}; ${AUTH_COOKIES.REFRESH_TOKEN}=${refresh}`
    );
    expect(res.status).toBe(401);
    expect(res.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)).toBeUndefined();
  });

  it('GET me uses the cached profile only while auth-svc is down', async () => {
    const f = setFetch(async () => json({}, 503));
    const cached = {
      id: '7',
      email: 'a@b.c',
      name: 'A',
      tier: 'F1',
      status: 'active',
      agentStatus: 'unlinked'
    };
    const res = await get(
      ['me'],
      `${AUTH_COOKIES.ACCESS_TOKEN}=${access}; ${AUTH_COOKIES.USER_PROFILE}=${encodeURIComponent(JSON.stringify(cached))}`
    );
    expect(res.status).toBe(200);
    expect(f).toHaveBeenCalledTimes(1);
    expect((await res.json()).data.user.email).toBe('a@b.c');

    // A suspension wins over the cached profile
    setFetch(async () => json({}, 403));
    const locked = await get(
      ['me'],
      `${AUTH_COOKIES.ACCESS_TOKEN}=${access}; ${AUTH_COOKIES.USER_PROFILE}=${encodeURIComponent(JSON.stringify(cached))}`
    );
    expect(locked.status).toBe(403);
  });

  it.each([401, 403])('GET me passes on a %d of auth-svc', async (status) => {
    setFetch(async () => json({ message: 'Account is locked' }, status));
    const res = await get(['me'], `${AUTH_COOKIES.ACCESS_TOKEN}=${access}`);
    expect(res.status).toBe(status);
    expect((await res.json()).error.code).toBe('SESSION_REFUSED');
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)).toBeUndefined();
  });

  it('GET me still answers from the token when auth-svc is down', async () => {
    setFetch(async () => json({}, 500));
    const res = await get(['me'], `${AUTH_COOKIES.ACCESS_TOKEN}=${access}`);
    expect(res.status).toBe(200);
  });

  it('GET me refetches the profile and stores only its cookie when no cache exists', async () => {
    setFetch(async () => json({ data: { email: 'fresh@x.y', role: 'F1' } }));
    const res = await get(
      ['me'],
      `${AUTH_COOKIES.ACCESS_TOKEN}=${access}; ${AUTH_COOKIES.REFRESH_TOKEN}=${refresh}`
    );
    expect(res.status).toBe(200);
    expect((await res.json()).data.user.email).toBe('fresh@x.y');
    expect(res.cookies.get(AUTH_COOKIES.USER_PROFILE)?.httpOnly).toBe(true);
    expect(res.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)).toBeUndefined();
  });
});
