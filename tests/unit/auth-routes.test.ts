import { describe, expect, it, mock, afterEach } from 'bun:test';
import { NextRequest, NextResponse } from 'next/server';
import {
  GET,
  POST,
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  PROFILE_COOKIE,
  BACKEND_AUTH_BASE,
  setAuthCookies,
  clearAuthCookies
} from '@/app/api/auth/[...path]/route';
import { AuthUser } from '@/lib/auth/types';

const b64url = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');

// Unsigned JWT with the given payload (the BFF never verifies signatures).
function fakeJwt(claims: Record<string, unknown>): string {
  return `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url(claims)}.sig`;
}

function setFetch(fn: (url: string | URL | Request, init?: RequestInit) => Promise<Response>) {
  const fetchMock = mock(fn);
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

const now = () => Math.floor(Date.now() / 1000);

const userAccess = fakeJwt({
  user_id: 42,
  tenant_id: 'tenant-1',
  role: 'F1',
  token_type: 'access',
  exp: now() + 3600
});

const userRefresh = fakeJwt({
  user_id: 42,
  role: 'F1',
  token_type: 'refresh',
  exp: now() + 7 * 24 * 3600
});

function tokenResponse(access: string, refresh: string, status = 200) {
  return new Response(
    JSON.stringify({
      status_code: status,
      message: 'Success',
      data: { status: true, access_token: access, refresh_token: refresh }
    }),
    { status, headers: { 'Content-Type': 'application/json' } }
  );
}

function loginRequest(email: string, password: string) {
  return new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
}

describe('Auth Route Handlers & Cookie Helpers', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('Cookie Helpers', () => {
    it('setAuthCookies sets httpOnly access, refresh, and profile cookies', () => {
      const res = NextResponse.json({ ok: true });
      const userProfile: AuthUser = {
        id: '42',
        email: 'trader@zentrix.io',
        name: 'Trader',
        tier: 'F1',
        status: 'active'
      };

      setAuthCookies(res, 'access_val', 'refresh_val', 900, userProfile, 2592000);

      const access = res.cookies.get(ACCESS_COOKIE);
      const refresh = res.cookies.get(REFRESH_COOKIE);
      const profile = res.cookies.get(PROFILE_COOKIE);

      expect(access?.value).toBe('access_val');
      expect(access?.httpOnly).toBe(true);
      expect(access?.maxAge).toBe(900);
      expect(access?.path).toBe('/');

      expect(refresh?.value).toBe('refresh_val');
      expect(refresh?.httpOnly).toBe(true);
      expect(refresh?.maxAge).toBe(2592000);

      expect(profile?.value).toBe(JSON.stringify(userProfile));
      expect(profile?.httpOnly).toBe(true);
    });

    it('clearAuthCookies sets cookies maxAge to 0', () => {
      const res = NextResponse.json({ ok: true });
      clearAuthCookies(res);

      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(PROFILE_COOKIE)?.maxAge).toBe(0);
    });
  });

  describe('GET /api/auth/[...path]', () => {
    it('GET me returns 401 when no cookies are provided', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/me');
      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('GET me returns 401 for a profile cookie without a valid access token', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: { cookie: `${PROFILE_COOKIE}=${JSON.stringify({ id: '1' })}` }
      });
      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('GET me automatically recovers session and rotates cookies when access token is expired but refresh token is valid', async () => {
      const expiredAccess = fakeJwt({
        user_id: 42,
        role: 'F1',
        token_type: 'access',
        exp: now() - 100
      });

      const calls: string[] = [];
      setFetch(async (url: string | URL | Request) => {
        calls.push(url.toString());
        if (url.toString().endsWith('/token/refresh')) {
          return tokenResponse(userAccess, userRefresh);
        }
        if (url.toString().endsWith('/me')) {
          return new Response(
            JSON.stringify({ data: { id: 42, email: 'trader@zentrix.io', name: 'Trader' } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      });

      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: { cookie: `${ACCESS_COOKIE}=${expiredAccess}; ${REFRESH_COOKIE}=${userRefresh}` }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(calls).toEqual([`${BACKEND_AUTH_BASE}/token/refresh`, `${BACKEND_AUTH_BASE}/me`]);
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user).toMatchObject({
        id: '42',
        email: 'trader@zentrix.io',
        tier: 'F1'
      });
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(userAccess);
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe(userRefresh);
    });

    it('GET me takes id and tier from the token, not the profile cookie', async () => {
      const spoofedProfile = {
        id: 'spoofed_id',
        email: 'spoofed@evil.com',
        name: 'Evil',
        tier: 'F0',
        status: 'active'
      };

      setFetch(async (url: string | URL | Request) => {
        if (url.toString().endsWith('/me')) {
          return new Response(
            JSON.stringify({ data: { id: 42, email: 'real@zentrix.io', name: 'Real' } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      });

      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          cookie: `${ACCESS_COOKIE}=${userAccess}; ${PROFILE_COOKIE}=${encodeURIComponent(
            JSON.stringify(spoofedProfile)
          )}`
        }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.data.user.id).toBe('42');
      expect(body.data.user.tier).toBe('F1');
      expect(body.data.user.email).toBe('real@zentrix.io');
    });

    it('GET me maps user tokens to F1', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: { cookie: `${ACCESS_COOKIE}=${userAccess}` }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(body.data.user.id).toBe('42');
      expect(body.data.user.tier).toBe('F1');
    });

    it('GET unknown endpoint returns 404', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/unknown');
      const res = await GET(req, { params: Promise.resolve({ path: ['unknown'] }) });
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/auth/[...path]', () => {
    it('POST sso callback exchanges tokens and sets session cookies with referral', async () => {
      const calls: string[] = [];
      let capturedBody: Record<string, unknown> = {};

      setFetch(async (url: string | URL | Request, init?: RequestInit) => {
        calls.push(url.toString());
        if (url.toString().endsWith('/sso/callback')) {
          capturedBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
          return new Response(
            JSON.stringify({
              code: 200,
              data: {
                access_token: userAccess,
                refresh_token: userRefresh,
                email: 'trader@zentrix.io'
              }
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.toString().endsWith('/me')) {
          return new Response(
            JSON.stringify({ data: { id: 42, email: 'trader@zentrix.io', name: 'Trader' } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      });

      const req = new NextRequest('http://localhost:3000/api/auth/sso/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_code: 'binance',
          code: 'auth_code_123',
          state: 'state_abc',
          login_ticket: 'ticket_xyz',
          referral_code: 'REF123'
        })
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['sso', 'callback'] }) });
      const body = await res.json();

      expect(calls).toContain(`${BACKEND_AUTH_BASE}/sso/callback`);
      expect(capturedBody).toMatchObject({
        tenant_code: 'binance',
        code: 'auth_code_123',
        login_ticket: 'ticket_xyz',
        referral_code: 'REF123'
      });
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user).toMatchObject({
        id: '42',
        email: 'trader@zentrix.io',
        tier: 'F1'
      });
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(userAccess);
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe(userRefresh);
    });

    it('POST login (user) loads name and email from auth-svc /me', async () => {
      const calls: string[] = [];
      setFetch(async (url: string | URL | Request, init?: RequestInit) => {
        calls.push(url.toString());
        if (url.toString().endsWith('/me')) {
          expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${userAccess}`);
          return new Response(
            JSON.stringify({ data: { id: 42, email: 'trader@zentrix.io', name: 'Trader' } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return tokenResponse(userAccess, 'user_refresh');
      });

      const res = await POST(loginRequest('trader@zentrix.io', 'pw'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(calls).toEqual([`${BACKEND_AUTH_BASE}/login`, `${BACKEND_AUTH_BASE}/me`]);
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user).toMatchObject({
        id: '42',
        email: 'trader@zentrix.io',
        name: 'Trader',
        tier: 'F1'
      });
    });

    it('POST login returns a generic message on upstream 401', async () => {
      setFetch(
        async () =>
          new Response(JSON.stringify({ status_code: 401, message: 'Invalid credentials' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          })
      );

      const res = await POST(loginRequest('bad@zentrix.io', 'wrong'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.message).toBe('Email hoặc mật khẩu không đúng');
    });

    it('POST login returns 502 when a 200 response carries no tokens', async () => {
      setFetch(
        async () =>
          new Response(JSON.stringify({ status_code: 200, data: {} }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          })
      );

      const res = await POST(loginRequest('a@zentrix.io', 'pw'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(res.status).toBe(502);
      expect(body.error.code).toBe('AUTH_FAILED');
    });

    it('POST register is not supported and never calls the backend', async () => {
      const fetchMock = setFetch(async () => new Response('{}'));
      const req = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'new@zentrix.io', password: 'pw' })
      });
      const res = await POST(req, { params: Promise.resolve({ path: ['register'] }) });
      const body = await res.json();

      expect(res.status).toBe(501);
      expect(body.error.code).toBe('NOT_SUPPORTED');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('POST logout revokes token on backend and clears auth cookies', async () => {
      let capturedUrl = '';
      let capturedBody = '';
      setFetch(async (url, init) => {
        capturedUrl = String(url);
        capturedBody = String(init?.body);
        return new Response('{"code":200,"message":"logged out successfully"}', { status: 200 });
      });

      const req = new NextRequest('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: { cookie: `${REFRESH_COOKIE}=r; ${ACCESS_COOKIE}=a` }
      });
      const res = await POST(req, { params: Promise.resolve({ path: ['logout'] }) });
      const body = await res.json();

      expect(capturedUrl).toContain('/api/v1/auth/logout');
      expect(capturedBody).toContain('"refresh_token":"r"');
      expect(body.success).toBe(true);
      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(PROFILE_COOKIE)?.maxAge).toBe(0);
    });

    it('POST refresh returns 401 when refresh token cookie is missing', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/refresh', { method: 'POST' });
      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('POST refresh calls /token/refresh and rotates cookies', async () => {
      let capturedUrl = '';
      let capturedBody: Record<string, unknown> = {};
      setFetch(async (url: string | URL | Request, init?: RequestInit) => {
        capturedUrl = url.toString();
        capturedBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
        return tokenResponse(userAccess, userRefresh);
      });

      const req = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        headers: { cookie: `${REFRESH_COOKIE}=old_refresh_token` }
      });
      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });

      expect(capturedUrl).toBe(`${BACKEND_AUTH_BASE}/token/refresh`);
      expect(capturedBody).toEqual({ refresh_token: 'old_refresh_token' });
      expect(res.status).toBe(200);
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(userAccess);
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe(userRefresh);
    });

    it('POST refresh clears cookies and returns 401 when upstream refresh fails', async () => {
      setFetch(
        async () =>
          new Response(JSON.stringify({ status_code: 401, message: 'expired' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          })
      );

      const req = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        headers: { cookie: `${REFRESH_COOKIE}=expired_token` }
      });
      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.error.code).toBe('SESSION_EXPIRED');
      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
    });

    it('POST sso authorize rejects open redirect or untrusted redirect_uri', async () => {
      const evilReq = new NextRequest('http://localhost:3000/api/auth/sso/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          redirect_uri: 'https://evil.com/phishing'
        })
      });
      const res = await POST(evilReq, { params: Promise.resolve({ path: ['sso', 'authorize'] }) });
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.error.message).toContain('open redirect');
    });

    it('POST sso authorize accepts safe relative redirect_uri', async () => {
      setFetch(
        async () =>
          new Response(JSON.stringify({ data: { redirect_url: 'https://broker.com/oauth' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          })
      );
      const validReq = new NextRequest('http://localhost:3000/api/auth/sso/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          redirect_uri: '/auth/sso/callback'
        })
      });
      const res = await POST(validReq, { params: Promise.resolve({ path: ['sso', 'authorize'] }) });
      expect(res.status).toBe(200);
    });

    it('POST unknown endpoint returns 404', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/invalid-action', {
        method: 'POST'
      });
      const res = await POST(req, { params: Promise.resolve({ path: ['invalid-action'] }) });
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.error.code).toBe('NOT_FOUND');
    });
  });
});
