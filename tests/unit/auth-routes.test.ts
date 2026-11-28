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

const adminAccess = fakeJwt({
  admin_id: 'adm-uuid-1',
  sub: 'adm-uuid-1',
  role: 'SUPER_ADMIN',
  token_type: 'admin_access',
  exp: now() + 3600
});
const adminRefresh = fakeJwt({
  admin_id: 'adm-uuid-1',
  role: 'SUPER_ADMIN',
  token_type: 'admin_refresh',
  exp: now() + 7 * 24 * 3600
});
const userAccess = fakeJwt({
  user_id: 42,
  tenant_id: 'tenant-1',
  role: 'F1',
  token_type: 'access',
  exp: now() + 3600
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

function loginRequest(email: string, password: string, totpCode = '123456') {
  return new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, totp_code: totpCode })
  });
}

function upstreamError(status: number, message: string) {
  return new Response(JSON.stringify({ status_code: status, message }), {
    status,
    headers: { 'Content-Type': 'application/json' }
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
        id: 'usr_123',
        email: 'test@zentrix.io',
        name: 'Test User',
        tier: 'F1',
        status: 'active'
      };

      setAuthCookies(res, 'access_jwt', 'refresh_jwt', 900, userProfile, 3600);

      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe('access_jwt');
      expect(res.cookies.get(ACCESS_COOKIE)?.httpOnly).toBe(true);
      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBe(900);

      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe('refresh_jwt');
      expect(res.cookies.get(REFRESH_COOKIE)?.httpOnly).toBe(true);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(3600);

      expect(res.cookies.get(PROFILE_COOKIE)?.value).toBe(JSON.stringify(userProfile));
      expect(res.cookies.get(PROFILE_COOKIE)?.httpOnly).toBe(true);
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
      const profile = { id: 'x', email: 'x@zentrix.io', name: 'X', tier: 'F0', status: 'active' };
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          cookie: `${PROFILE_COOKIE}=${encodeURIComponent(JSON.stringify(profile))}; ${ACCESS_COOKIE}=not-a-jwt`
        }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      expect(res.status).toBe(401);
    });

    it('GET me automatically recovers session and rotates cookies when access token is expired but refresh token is valid', async () => {
      setFetch(async (url) => {
        if (String(url).includes('/token/refresh')) {
          return new Response(
            JSON.stringify({
              status_code: 200,
              data: {
                status: true,
                access_token: userAccess,
                refresh_token: 'new_refreshed_token'
              }
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response('{}', { status: 404 });
      });

      const expiredAccess = fakeJwt({ exp: Math.floor(Date.now() / 1000) - 300 });
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          cookie: `${ACCESS_COOKIE}=${expiredAccess}; ${REFRESH_COOKIE}=valid_refresh_token`
        }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.data.user.id).toBe('42');
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(userAccess);
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe('new_refreshed_token');
    });

    it('GET me takes id and tier from the token, not the profile cookie', async () => {
      const tampered = { id: 'evil', email: 'u@zentrix.io', name: 'User U', tier: 'F0' };
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          cookie: `${PROFILE_COOKIE}=${encodeURIComponent(JSON.stringify(tampered))}; ${ACCESS_COOKIE}=${userAccess}`
        }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.data.user.id).toBe('42');
      expect(body.data.user.tier).toBe('F1');
      expect(body.data.user.email).toBe('u@zentrix.io');
      expect(body.data.user.name).toBe('User U');
    });

    it('GET me maps admin tokens to F0', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: { cookie: `${ACCESS_COOKIE}=${adminAccess}` }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(body.data.user.id).toBe('adm-uuid-1');
      expect(body.data.user.tier).toBe('F0');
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
    it('POST login posts email, password and totp_code to auth-svc /admin/login and skips /me', async () => {
      const calls: string[] = [];
      let capturedBody: Record<string, unknown> = {};

      setFetch(async (url: string | URL | Request, init?: RequestInit) => {
        calls.push(url.toString());
        capturedBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
        return tokenResponse(adminAccess, adminRefresh);
      });

      const res = await POST(loginRequest(' Admin@Sim.Local ', 'pw', '012345'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(calls).toEqual([`${BACKEND_AUTH_BASE}/admin/login`]);
      expect(capturedBody).toEqual({
        email: 'admin@sim.local',
        password: 'pw',
        totp_code: '012345'
      });
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user).toMatchObject({
        id: 'adm-uuid-1',
        email: 'admin@sim.local',
        tier: 'F0'
      });
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(adminAccess);
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe(adminRefresh);
      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBeGreaterThan(3590);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBeGreaterThan(7 * 24 * 3600 - 10);
    });

    it('POST login rejects a missing or malformed TOTP code without calling auth-svc', async () => {
      const fetchMock = setFetch(async () => tokenResponse(adminAccess, adminRefresh));

      for (const code of ['', '12345', '1234567', 'abcdef']) {
        const res = await POST(loginRequest('admin@sim.local', 'pw', code), {
          params: Promise.resolve({ path: ['login'] })
        });
        const body = await res.json();
        expect(res.status).toBe(400);
        expect(body.error.code).toBe('INVALID_INPUT');
      }
      expect(fetchMock.mock.calls.length).toBe(0);
    });

    it('POST login maps every upstream 401 to one generic invalid-credentials error', async () => {
      setFetch(async () => upstreamError(401, 'User not found'));

      const res = await POST(loginRequest('bad@zentrix.io', 'wrong'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.error.code).toBe('INVALID_CREDENTIALS');
      expect(body.error.message).toBe('Invalid credentials');
      expect(res.cookies.get(ACCESS_COOKIE)).toBeUndefined();
    });

    it('POST login maps 403 to account locked', async () => {
      setFetch(async () => upstreamError(403, 'Account is locked'));

      const res = await POST(loginRequest('admin@sim.local', 'pw'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(res.status).toBe(403);
      expect(body.error.code).toBe('ACCOUNT_LOCKED');
    });

    it('POST login hides the upstream message on 410 and other failures', async () => {
      setFetch(async () => upstreamError(410, 'Password login is disabled'));

      const res = await POST(loginRequest('admin@sim.local', 'pw'), {
        params: Promise.resolve({ path: ['login'] })
      });
      const body = await res.json();

      expect(res.status).toBe(410);
      expect(body.error.code).toBe('AUTH_FAILED');
      expect(body.error.message).toBe('Login failed');
    });

    it('POST login returns 502 when a 200 response carries no tokens', async () => {
      setFetch(
        async () =>
          new Response(JSON.stringify({ status_code: 200, message: 'Success', data: {} }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          })
      );

      const res = await POST(loginRequest('a@zentrix.io', 'pw'), {
        params: Promise.resolve({ path: ['login'] })
      });

      expect(res.status).toBe(502);
      expect(res.cookies.get(ACCESS_COOKIE)).toBeUndefined();
    });

    it('POST register is not supported and never calls the backend', async () => {
      const fetchMock = setFetch(async () => new Response('{}'));

      const req = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: 'N', email: 'n@zentrix.io', password: 'p' })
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
        return tokenResponse(adminAccess, adminRefresh);
      });

      const req = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        headers: { cookie: `${REFRESH_COOKIE}=old_refresh_token` }
      });
      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });

      expect(capturedUrl).toBe(`${BACKEND_AUTH_BASE}/token/refresh`);
      expect(capturedBody).toEqual({ refresh_token: 'old_refresh_token' });
      expect(res.status).toBe(200);
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(adminAccess);
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe(adminRefresh);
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
