import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest, type NextResponse } from 'next/server';
import { GET as authGet, POST as authPost } from '@/app/api/auth/[...path]/route';
import { POST as notificationsPost } from '@/app/api/notifications/route';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler } from '@/lib/gateway/generic-proxy';
import { proxy } from '@/proxy';

const APP = 'https://app.zentrix.cash';
const SIBLING = 'https://evil.zentrix.cash';
const JSON_TYPE = { 'content-type': 'application/json' };
const env = process.env as Record<string, string | undefined>;
const savedEnv = {
  NODE_ENV: env.NODE_ENV,
  APP_ORIGIN: env.APP_ORIGIN,
  NEXT_PUBLIC_APP_URL: env.NEXT_PUBLIC_APP_URL,
  TENANT_APP_ORIGIN: env.TENANT_APP_ORIGIN
};
const realFetch = globalThis.fetch;

const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const nowSeconds = () => Math.floor(Date.now() / 1000);
const jwt = (claims: Record<string, unknown>) =>
  `${b64url({ alg: 'RS256' })}.${b64url(claims)}.sig`;
const accessToken = (jti: string, ttl = 3600) =>
  jwt({
    user_id: 7,
    tenant_id: 't',
    role: 'F1',
    token_type: 'access',
    jti,
    exp: nowSeconds() + ttl
  });

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: JSON_TYPE });

function setFetch(fn: (url: string, init?: RequestInit) => Promise<Response>) {
  const spy = mock((url: string | URL | Request, init?: RequestInit) => fn(String(url), init));
  globalThis.fetch = spy as unknown as typeof fetch;
  return spy;
}

const wallet = createProxyHandler(SERVICE_CONFIGS.WALLET);
const ctx = (path: string[]) => ({ params: Promise.resolve({ path }) });

type Send = (req: NextRequest) => Promise<NextResponse | Response>;
const ROUTES: [string, Send][] = [
  ['wallet/withdrawals', (r) => wallet(r, ctx(['withdrawals']))],
  ['wallet/payout-wallets', (r) => wallet(r, ctx(['payout-wallets']))],
  ['wallet/payout-wallets/otp', (r) => wallet(r, ctx(['payout-wallets', 'otp']))],
  ['wallet/agreements/r2', (r) => wallet(r, ctx(['agreements', 'r2']))],
  ['wallet/auto-withdraw', (r) => wallet(r, ctx(['auto-withdraw']))],
  ['auth/logout', (r) => authPost(r, ctx(['logout']))],
  ['auth/refresh', (r) => authPost(r, ctx(['refresh']))],
  ['auth/sso/callback', (r) => authPost(r, ctx(['sso', 'callback']))],
  ['notifications', (r) => notificationsPost(r)]
];

const post = (path: string, headers: Record<string, string>, body: string | undefined = '{}') =>
  new NextRequest(`${APP}/api/${path}`, {
    method: 'POST',
    headers: { cookie: `${AUTH_COOKIES.REFRESH_TOKEN}=r`, ...headers },
    body
  });

beforeEach(() => {
  env.NODE_ENV = 'production';
  env.APP_ORIGIN = APP;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
});

const OWN_PAGE: Record<string, string>[] = [{ origin: APP }, { 'sec-fetch-site': 'same-origin' }];

describe('CSRF: requests from other sites', () => {
  const ATTACKS: [string, Record<string, string>, number][] = [
    ['sibling subdomain', { ...JSON_TYPE, origin: SIBLING, 'sec-fetch-site': 'same-site' }, 403],
    ['sibling that spoofs Host', { ...JSON_TYPE, origin: SIBLING, host: 'evil.zentrix.cash' }, 403],
    [
      'sibling claiming same-origin',
      { ...JSON_TYPE, origin: SIBLING, 'sec-fetch-site': 'same-origin' },
      403
    ],
    ['opaque origin', { ...JSON_TYPE, origin: 'null' }, 403],
    ['other scheme', { ...JSON_TYPE, origin: 'http://app.zentrix.cash' }, 403],
    ['localhost in production', { ...JSON_TYPE, origin: 'http://localhost:3000' }, 403],
    ['no Origin, same-site', { ...JSON_TYPE, 'sec-fetch-site': 'same-site' }, 403],
    ['no Origin and no Sec-Fetch-Site', JSON_TYPE, 403],
    ['plain form body', { 'content-type': 'text/plain', origin: APP }, 415]
  ];

  for (const [route, send] of ROUTES) {
    it.each(ATTACKS)(`${route} refuses: %s`, async (_name, headers, status) => {
      const upstream = setFetch(async () => reply({}));
      expect((await send(post(route, headers))).status).toBe(status);
      expect(upstream).not.toHaveBeenCalled();
    });

    it(`${route} fails closed in production without a configured origin`, async () => {
      delete env.APP_ORIGIN;
      delete env.NEXT_PUBLIC_APP_URL;
      const upstream = setFetch(async () => reply({}));
      expect((await send(post(route, { ...JSON_TYPE, origin: APP }))).status).toBe(503);
      expect(upstream).not.toHaveBeenCalled();
    });
  }

  it('the middleware refuses before it would rotate the session', async () => {
    const upstream = setFetch(async () => reply({}));
    const res = await proxy(post('wallet/withdrawals', { ...JSON_TYPE, origin: SIBLING }));
    expect(res.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('own pages still work, with Origin or with Sec-Fetch-Site only', async () => {
    const upstream = setFetch(async () => reply({ ok: true }));
    for (const own of OWN_PAGE) {
      const res = await wallet(
        post('wallet/withdrawals', { ...JSON_TYPE, ...own }),
        ctx(['withdrawals'])
      );
      expect(res.status).toBe(200);
    }
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  it('logout without a body works from an own page', async () => {
    setFetch(async () => reply({}));
    const req = new NextRequest(`${APP}/api/auth/logout`, {
      method: 'POST',
      headers: { origin: APP }
    });
    expect((await authPost(req, ctx(['logout']))).status).toBe(200);
  });

  it('SSO login accepts the own callback and refuses a sibling callback', async () => {
    setFetch(async () => reply({ data: { authorization_url: 'https://b/x', login_ticket: 'lt' } }));
    const authorize = (origin: string) =>
      authPost(
        post(
          'auth/sso/authorize',
          { ...JSON_TYPE, origin: APP, host: new URL(origin).host },
          JSON.stringify({ redirect_uri: `${origin}/auth/sso/callback` })
        ),
        ctx(['sso', 'authorize'])
      );
    expect((await authorize(APP)).status).toBe(200);
    expect((await authorize(SIBLING)).status).toBe(400);
  });
});

describe('proxy path: segments parsed a second time', () => {
  const BAD_SEGMENTS = [
    '..',
    '.',
    '...',
    '',
    '?x=1',
    'a?b',
    'a#b',
    '\t..',
    '.\t.',
    '.\n.',
    '..\r',
    '.. ',
    ' ..',
    'a b',
    '%2e%2e',
    '%2E.',
    '%3F',
    '%23',
    '%09',
    '%0a',
    'a/b',
    'a\\b',
    'a;b',
    '\u0000',
    '\uFF0E\uFF0E'
  ];

  it.each(BAD_SEGMENTS)('refuses segment %j', async (segment) => {
    const upstream = setFetch(async () => reply({}));
    const paths = [[segment], ['balances', segment], [segment, segment, segment, 'metrics']];
    for (const path of paths) {
      const res = await wallet(new NextRequest(`${APP}/api/wallet/x`), ctx(path));
      expect(res.status).toBe(400);
    }
    expect(upstream).not.toHaveBeenCalled();
  });

  it('keeps the origin and prefix for allowed characters', async () => {
    const upstream = setFetch(async () => reply({}));
    const handler = createProxyHandler({
      name: 'S',
      baseUrl: 'https://svc.internal',
      prefix: '/api/v1'
    });
    await handler(new NextRequest(`${APP}/api/x?next=/../metrics`), ctx(['@evil.com', 'a:b']));
    const url = new URL(String(upstream.mock.calls[0][0]));
    expect(url.origin).toBe('https://svc.internal');
    expect(url.pathname).toBe('/api/v1/@evil.com/a:b');
  });

  it('does not follow an upstream redirect with the service key', async () => {
    const upstream = setFetch(async () => reply({}));
    await wallet(new NextRequest(`${APP}/api/wallet/x`), ctx(['x']));
    expect(upstream.mock.calls[0][1]?.redirect).toBe('manual');
  });
});

/** Like auth-svc: one caller wins the rotation, every other caller gets 401. */
function rotatingBackend() {
  const used = new Set<string>();
  return setFetch(async (url, init) => {
    if (!url.endsWith('/token/refresh')) return reply({ data: { id: 7, email: 'a@b.c' } });
    await new Promise((resolve) => setTimeout(resolve, 30));
    const token = JSON.parse(String(init?.body)).refresh_token as string;
    if (used.has(token)) return reply({}, 401);
    used.add(token);
    return reply({
      data: { access_token: accessToken(`new-${token}`), refresh_token: `${token}-next` }
    });
  });
}

const signedIn = (path: string, refresh: string, extra = '', init: { method?: string } = {}) =>
  new NextRequest(`${APP}${path}`, {
    ...init,
    headers: {
      origin: APP,
      cookie: `${AUTH_COOKIES.ACCESS_TOKEN}=${accessToken('old', -10)}; ${AUTH_COOKIES.REFRESH_TOKEN}=${refresh}${extra}`
    }
  });

const refreshCalls = (spy: ReturnType<typeof setFetch>) =>
  spy.mock.calls.filter(([url]) => String(url).endsWith('/token/refresh')).length;

describe('refresh: parallel requests with one expired token', () => {
  it('pages, API calls, /me and /refresh share one rotation and stay signed in', async () => {
    const backend = rotatingBackend();
    const results = await Promise.all([
      proxy(signedIn('/dashboard/wallet', 'par')),
      proxy(signedIn('/dashboard/trades', 'par')),
      proxy(signedIn('/api/wallet/balances', 'par')),
      authGet(signedIn('/api/auth/me', 'par'), ctx(['me'])),
      authPost(signedIn('/api/auth/refresh', 'par', '', { method: 'POST' }), ctx(['refresh']))
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    for (const res of results) {
      expect(res.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)?.value).toBe('par-next');
    }
    expect(refreshCalls(backend)).toBe(1);

    const late = await proxy(signedIn('/dashboard/wallet', 'par'));
    expect(late.status).toBe(200);
    expect(refreshCalls(backend)).toBe(1);
  });

  it('hands the new token to the same request', async () => {
    rotatingBackend();
    const res = await proxy(signedIn('/dashboard/wallet', 'fwd'));
    expect(res.headers.get('x-middleware-request-cookie')).toContain(
      `${AUTH_COOKIES.REFRESH_TOKEN}=fwd-next`
    );
  });

  it('retries once when another server rotated the token, then asks to sign in', async () => {
    setFetch(async () => reply({}, 401));
    const first = await proxy(signedIn('/dashboard/wallet?tab=1', 'lost'));
    expect(first.headers.get('location')).toBe(`${APP}/dashboard/wallet?tab=1`);
    expect(first.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)).toBeUndefined();

    const second = await proxy(signedIn('/dashboard/wallet', 'lost', '; zentrix_refresh_retry=1'));
    expect(second.headers.get('location')).toContain('/auth/sign-in');
    expect(second.cookies.get(AUTH_COOKIES.REFRESH_TOKEN)).toBeUndefined();
  });

  it('a backend outage does not end the session', async () => {
    setFetch(async () => {
      throw new Error('down');
    });
    const res = await authPost(
      signedIn('/api/auth/refresh', 'out', '', { method: 'POST' }),
      ctx(['refresh'])
    );
    expect(res.status).toBe(503);
    expect((res as NextResponse).cookies.get(AUTH_COOKIES.REFRESH_TOKEN)).toBeUndefined();
  });

  it('logout forgets the shared pair', async () => {
    const backend = rotatingBackend();
    const refresh = () => proxy(signedIn('/api/wallet/balances', 'bye'));
    expect((await refresh()).status).toBe(200);
    await authPost(
      signedIn('/api/auth/logout', 'bye-next', '', { method: 'POST' }),
      ctx(['logout'])
    );
    expect((await refresh()).status).toBe(401);
    expect(refreshCalls(backend)).toBe(1);
  });
});

describe('token exposure: no response body carries a token', () => {
  it('callback, authorize, refresh, me and logout keep tokens in httpOnly cookies', async () => {
    const access = accessToken('SECRET');
    const refresh = 'SECRET-REFRESH';
    const pair = { access_token: access, refresh_token: refresh };
    setFetch(async () =>
      reply({
        data: { ...pair, id: 7, email: 'a@b.c', authorization_url: 'https://b', login_ticket: 'lt' }
      })
    );
    const own = { ...JSON_TYPE, origin: APP };
    const login = JSON.stringify({ code: 'c', state: 's', login_ticket: 'l', redirect_uri: '/cb' });
    const withRefresh = (path: string, token: string) =>
      signedIn(path, token, '', { method: 'POST' });
    const responses = await Promise.all([
      authPost(post('auth/sso/callback', own, login), ctx(['sso', 'callback'])),
      authPost(post('auth/sso/authorize', own, login), ctx(['sso', 'authorize'])),
      authPost(withRefresh('/api/auth/refresh', 'tok-a'), ctx(['refresh'])),
      authGet(signedIn('/api/auth/me', 'tok-b'), ctx(['me'])),
      authPost(withRefresh('/api/auth/logout', 'tok-c'), ctx(['logout']))
    ]);
    for (const res of responses) {
      expect(res.status).toBe(200);
      const body = await res.text();
      for (const secret of [access, refresh, 'access_token', 'refresh_token']) {
        expect(body).not.toContain(secret);
      }
      for (const name of [AUTH_COOKIES.ACCESS_TOKEN, AUTH_COOKIES.REFRESH_TOKEN]) {
        const cookie = (res as NextResponse).cookies.get(name);
        if (cookie?.value) expect(cookie.httpOnly).toBe(true);
      }
    }
  });
});

const sentTenant = (spy: ReturnType<typeof setFetch>) =>
  JSON.parse(String((spy.mock.calls[0]![1] as RequestInit).body)).tenant_code;

describe('one address per broker', () => {
  const ALPHA = 'https://alpha-portal.zentrix.cash';
  const BETA = 'https://beta-portal.zentrix.cash';
  const SSO = { code: 'c', state: 's', login_ticket: 't', tenant_code: 'sim' };
  const at = (origin: string, from: string, path: string, body: unknown) =>
    new NextRequest(`${origin}/api/auth/sso/${path}`, {
      method: 'POST',
      headers: { ...JSON_TYPE, host: new URL(origin).host, origin: from },
      body: JSON.stringify(body)
    });
  const authorize = (origin: string, from = origin, redirectTo = origin) =>
    authPost(
      at(origin, from, 'authorize', {
        tenant_code: 'sim',
        redirect_uri: `${redirectTo}/auth/sso/callback`
      }),
      ctx(['sso', 'authorize'])
    );

  beforeEach(() => {
    env.TENANT_APP_ORIGIN = 'https://{code}-portal.zentrix.cash';
  });

  it('takes the broker from the address, not from the page', async () => {
    const upstream = setFetch(async () =>
      reply({ data: { authorization_url: 'u', login_ticket: 't' } })
    );
    expect((await authorize(ALPHA)).status).toBe(200);
    expect(sentTenant(upstream)).toBe('alpha');

    const exchange = setFetch(async () => reply({}, 401));
    await authPost(at(BETA, BETA, 'callback', SSO), ctx(['sso', 'callback']));
    expect(sentTenant(exchange)).toBe('beta');
  });

  it('keeps the shared address for the broker it was built for', async () => {
    const upstream = setFetch(async () => reply({ data: {} }));
    expect((await authorize(APP)).status).toBe(200);
    expect(sentTenant(upstream)).toBe('sim');
  });

  it.each([
    ['another broker', ALPHA, BETA],
    ['the shared address', ALPHA, APP],
    ['a broker on the shared address', APP, ALPHA],
    ['plain http', ALPHA, 'http://alpha-portal.zentrix.cash'],
    ['an unrelated sibling', ALPHA, SIBLING]
  ])('refuses a request from %s', async (_name, target, from) => {
    const upstream = setFetch(async () => reply({}));
    expect((await authorize(target, from)).status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('refuses a callback on another broker', async () => {
    const upstream = setFetch(async () => reply({}));
    expect((await authorize(ALPHA, ALPHA, BETA)).status).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    'a.b-portal.zentrix.cash',
    '-portal.zentrix.cash',
    'alpha-portal.zentrix.cash.evil.com'
  ])('does not treat %s as a broker', async (host) => {
    setFetch(async () => reply({}));
    expect((await authorize(`https://${host}`)).status).toBe(403);
  });

  it('serves only the shared address while the setting is empty', async () => {
    delete env.TENANT_APP_ORIGIN;
    setFetch(async () => reply({}));
    expect((await authorize(ALPHA)).status).toBe(403);
  });
});
