import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';

// Mutable cookie jar behind a next/headers stub; empty by default like an unauthenticated request
const cookieJar = new Map<string, string>();
mock.module('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined)
  }),
  headers: async () => new Headers()
}));

const { NextRequest } = await import('next/server');
const { GET, POST, ACCESS_COOKIE, PROFILE_COOKIE } = await import('@/app/api/auth/[...path]/route');
const { SERVICE_CONFIGS } = await import('@/lib/gateway/constants');
const { fetchReferralInfo, needsReferralRefresh } = await import('@/lib/auth/referral.server');
const { getServerAuthUser, getViewPersona } = await import('@/lib/view-persona.server');
const { getServerAuthRequestOptions } = await import('@/lib/services/server-auth');
const { resolveReferral } = await import('@/components/layout/resolve-referral');
const { AUTH_COOKIES } = await import('@/lib/auth/constants');
const { ViewPersona } = await import('@/lib/view-persona');

const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const fakeJwt = (claims: Record<string, unknown>) =>
  `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url(claims)}.sig`;
const exp = () => Math.floor(Date.now() / 1000) + 3600;

const TENANT = 'tenant-1';
const userToken = (role: string, tenantUserId: string) =>
  fakeJwt({
    user_id: 42,
    tenant_id: TENANT,
    tenant_user_id: tenantUserId,
    role,
    token_type: 'access',
    exp: exp()
  });
const f0Access = userToken('F0', 'tu-f0');
const f1Access = userToken('F1', 'tu-f1');
const f2Access = userToken('F2', 'tu-f2');
const TREE_ME_URL = `${SERVICE_CONFIGS.WALLET.baseUrl}${SERVICE_CONFIGS.WALLET.prefix}/tree/me`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function setFetch(fn: (url: string, init?: RequestInit) => Promise<Response>) {
  const fetchMock = mock((url: string | URL | Request, init?: RequestInit) =>
    fn(url.toString(), init)
  );
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

type TreeNode = Partial<Record<string, string | null>>;
const node = (role: string, extra: TreeNode = {}): TreeNode => ({
  tenant_id: TENANT,
  tenant_user_id: `tu-${role.toLowerCase()}`,
  role,
  referral_code: null,
  parent_tenant_user_id: null,
  linked_at: null,
  ...extra
});

// Fake auth-svc + wallet-svc; `tree` undefined makes /tree/me fail
function backendFor(access: string, tree?: TreeNode, treeStatus = 200) {
  return async (url: string): Promise<Response> => {
    if (url.endsWith('/sso/callback')) {
      return json({
        data: { access_token: access, refresh_token: 'refresh', email: 'u@zentrix.io' }
      });
    }
    if (url.endsWith('/auth/me'))
      return json({ data: { id: 42, email: 'u@zentrix.io', name: 'U' } });
    if (url === TREE_ME_URL) {
      return tree
        ? json({ status_code: treeStatus, message: 'ok', data: tree }, treeStatus)
        : json({}, 500);
    }
    return json({}, 404);
  };
}

const ssoCallback = () =>
  POST(
    new NextRequest('http://localhost:3000/api/auth/sso/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'c', state: 's', login_ticket: 't' })
    }),
    { params: Promise.resolve({ path: ['sso', 'callback'] }) }
  );

const meRequest = (access: string, profile?: Record<string, unknown>, query = '') =>
  new NextRequest(`http://localhost:3000/api/auth/me${query}`, {
    headers: {
      cookie: [
        `${ACCESS_COOKIE}=${access}`,
        profile ? `${PROFILE_COOKIE}=${encodeURIComponent(JSON.stringify(profile))}` : ''
      ]
        .filter(Boolean)
        .join('; ')
    }
  });
const getMe = (req: InstanceType<typeof NextRequest>) =>
  GET(req, { params: Promise.resolve({ path: ['me'] }) });
const profileCookie = (
  res: Response & { cookies: { get(n: string): { value: string } | undefined } }
) => JSON.parse(res.cookies.get(PROFILE_COOKIE)?.value ?? '{}');

describe('Referral info from wallet-svc /tree/me', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => cookieJar.clear());
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('SSO login stores the F1 code and link status, calling /tree/me with the caller token', async () => {
    const fetchMock = setFetch(
      backendFor(f1Access, node('F1', { referral_code: 'REAL-F1', parent_tenant_user_id: 'tu-f0' }))
    );

    const res = await ssoCallback();
    const body = await res.json();

    expect(body.data.user).toMatchObject({ referralCode: 'REAL-F1', referralStatus: 'linked' });
    expect(profileCookie(res).referralCode).toBe('REAL-F1');
    const treeCall = fetchMock.mock.calls.find(([u]) => String(u) === TREE_ME_URL);
    expect(new Headers(treeCall?.[1]?.headers).get('authorization')).toBe(`Bearer ${f1Access}`);
  });

  it('SSO login marks an F2 without upline as unlinked so the link flow is reachable', async () => {
    setFetch(backendFor(f2Access, node('F2')));

    const res = await ssoCallback();
    const body = await res.json();

    expect(body.data.user.referralStatus).toBe('unlinked');
    expect(body.data.user.referralCode).toBeUndefined();
    expect(profileCookie(res).referralStatus).toBe('unlinked');
  });

  it('SSO login marks an F2 with linked_at as linked', async () => {
    setFetch(backendFor(f2Access, node('F2', { linked_at: '2026-10-24T09:30:00Z' })));
    const body = await (await ssoCallback()).json();
    expect(body.data.user.referralStatus).toBe('linked');
  });

  it('SSO login keeps the status unknown when /tree/me fails', async () => {
    setFetch(backendFor(f2Access));
    const body = await (await ssoCallback()).json();
    expect(body.data.user.referralStatus).toBeUndefined();
    expect(body.data.user.referralCode).toBeUndefined();
  });

  it('GET me reloads an unlinked F2 and persists the new linked status', async () => {
    setFetch(backendFor(f2Access, node('F2', { parent_tenant_user_id: 'tu-f1' })));

    const res = await getMe(
      meRequest(f2Access, { email: 'u@zentrix.io', referralStatus: 'unlinked' })
    );
    const body = await res.json();

    expect(body.data.user.referralStatus).toBe('linked');
    expect(profileCookie(res).referralStatus).toBe('linked');
  });

  it('GET me lazily loads a missing IB code and persists it in the profile cookie', async () => {
    setFetch(
      backendFor(f1Access, node('F1', { referral_code: 'LAZY-F1', parent_tenant_user_id: 'tu-f0' }))
    );

    const res = await getMe(meRequest(f1Access, { email: 'u@zentrix.io', name: 'U' }));
    const body = await res.json();

    expect(body.data.user.referralCode).toBe('LAZY-F1');
    expect(profileCookie(res).referralCode).toBe('LAZY-F1');
  });

  it('GET me reuses complete stored info without calling wallet-svc', async () => {
    const fetchMock = setFetch(backendFor(f1Access));

    const res = await getMe(
      meRequest(f1Access, { referralCode: 'STORED', referralStatus: 'linked' })
    );
    const body = await res.json();

    expect(body.data.user).toMatchObject({ referralCode: 'STORED', referralStatus: 'linked' });
    expect(fetchMock.mock.calls.length).toBe(0);
  });

  it('GET me?refresh=referral forces a reload even for a linked profile', async () => {
    const fetchMock = setFetch(
      backendFor(f2Access, node('F2', { linked_at: '2026-10-24T09:30:00Z' }))
    );

    await getMe(meRequest(f2Access, { referralStatus: 'linked' }, '?refresh=referral'));

    expect(fetchMock.mock.calls.some(([u]) => String(u) === TREE_ME_URL)).toBe(true);
  });

  it('GET me keeps the stored status and writes no cookie when /tree/me fails', async () => {
    setFetch(backendFor(f2Access));

    const res = await getMe(meRequest(f2Access, { referralStatus: 'unlinked' }));
    const body = await res.json();

    expect(body.data.user.referralStatus).toBe('unlinked');
    expect(res.cookies.get(PROFILE_COOKIE)).toBeUndefined();
  });

  it('fetchReferralInfo derives info per role and returns nothing on errors', async () => {
    const claims = (role: string) => ({
      tenant_id: TENANT,
      tenant_user_id: 'tu',
      role,
      exp: exp()
    });

    setFetch(backendFor(f0Access, node('F0', { referral_code: 'F0CODE' })));
    expect(await fetchReferralInfo(f0Access, claims('F0'))).toEqual({ referralCode: 'F0CODE' });

    // F2 never exposes a code even if one leaks into the payload
    setFetch(backendFor(f2Access, node('F2', { referral_code: 'X', parent_tenant_user_id: 'p' })));
    expect(await fetchReferralInfo(f2Access, claims('F2'))).toEqual({ referralStatus: 'linked' });

    setFetch(backendFor(f2Access, node('F2'), 404));
    expect(await fetchReferralInfo(f2Access, claims('F2'))).toEqual({});

    const fetchMock = setFetch(backendFor(f2Access, node('F2')));
    expect(await fetchReferralInfo('admin', { token_type: 'admin_access', exp: exp() })).toEqual(
      {}
    );
    expect(fetchMock.mock.calls.length).toBe(0);
  });

  it('needsReferralRefresh only skips complete, terminal info', () => {
    const claims = (role: string) => ({
      tenant_id: TENANT,
      tenant_user_id: 'tu',
      role,
      exp: exp()
    });
    expect(needsReferralRefresh({ referralCode: 'C' }, claims('F0'))).toBe(false);
    expect(needsReferralRefresh({}, claims('F0'))).toBe(true);
    expect(
      needsReferralRefresh({ referralCode: 'C', referralStatus: 'linked' }, claims('F1'))
    ).toBe(false);
    expect(needsReferralRefresh({ referralStatus: 'linked' }, claims('F2'))).toBe(false);
    expect(needsReferralRefresh({ referralStatus: 'unlinked' }, claims('F2'))).toBe(true);
    expect(needsReferralRefresh({}, claims('F2'))).toBe(true);
    expect(needsReferralRefresh({}, { token_type: 'admin_access', exp: exp() })).toBe(false);
  });
});

describe('Server auth helpers', () => {
  beforeEach(() => cookieJar.clear());

  it('forwards the access token cookie as a bearer header', async () => {
    cookieJar.set(AUTH_COOKIES.ACCESS_TOKEN, f1Access);
    const options = await getServerAuthRequestOptions();
    expect(new Headers(options.headers).get('authorization')).toBe(`Bearer ${f1Access}`);
    expect(options.cache).toBe('no-store');
  });

  it('sends no auth header when there is no session', async () => {
    const options = await getServerAuthRequestOptions();
    expect(new Headers(options.headers).has('authorization')).toBe(false);
  });

  it('keeps referral status unknown instead of defaulting to unlinked', async () => {
    cookieJar.set(AUTH_COOKIES.ACCESS_TOKEN, f2Access);
    cookieJar.set(AUTH_COOKIES.USER_PROFILE, JSON.stringify({ email: 'u@zentrix.io' }));
    const user = await getServerAuthUser();
    expect(user?.tenantUserId).toBe('tu-f2');
    expect(user?.referralStatus).toBeUndefined();
    expect(await getViewPersona()).toBe(ViewPersona.F2);
  });

  it('maps an explicitly unlinked F2 to the unlinked persona', async () => {
    cookieJar.set(AUTH_COOKIES.ACCESS_TOKEN, f2Access);
    cookieJar.set(AUTH_COOKIES.USER_PROFILE, JSON.stringify({ referralStatus: 'unlinked' }));
    expect(await getViewPersona()).toBe(ViewPersona.F2_UNLINKED);
  });
});

describe('resolveReferral (sidebar)', () => {
  const base = { id: '1', email: 'u@zentrix.io', name: 'U', status: 'active' as const };

  it('shows nothing instead of a seed code when the IB code is unknown', () => {
    expect(resolveReferral(null)).toEqual({ kind: 'none' });
    expect(resolveReferral({ ...base, tier: 'F0' })).toEqual({ kind: 'none' });
    expect(resolveReferral({ ...base, tier: 'F1' })).toEqual({ kind: 'none' });
  });

  it('shows the real IB code with the right audience', () => {
    expect(resolveReferral({ ...base, tier: 'F0', referralCode: 'F0CODE' })).toEqual({
      kind: 'own',
      code: 'F0CODE',
      audience: 'f1'
    });
    expect(resolveReferral({ ...base, tier: 'F1', referralCode: 'F1CODE' })).toEqual({
      kind: 'own',
      code: 'F1CODE',
      audience: 'f2'
    });
  });

  it('only shows the unlinked CTA for F2 when the status is known', () => {
    expect(resolveReferral({ ...base, tier: 'F2' })).toEqual({ kind: 'none' });
    expect(resolveReferral({ ...base, tier: 'F2', referralStatus: 'unlinked' })).toEqual({
      kind: 'unlinked'
    });
  });
});
