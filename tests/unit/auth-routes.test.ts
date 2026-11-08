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

describe('Auth Route Handlers & Cookie Helpers', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('Cookie Helpers', () => {
    it('setAuthCookies sets access, refresh, and profile cookies properly', () => {
      const res = NextResponse.json({ ok: true });
      const userProfile: AuthUser = {
        id: 'usr_123',
        email: 'test@zentrix.io',
        name: 'Test User',
        tier: 'F1',
        status: 'active'
      };

      setAuthCookies(res, 'access_jwt', 'refresh_jwt', 900, userProfile);

      const accessCookie = res.cookies.get(ACCESS_COOKIE);
      const refreshCookie = res.cookies.get(REFRESH_COOKIE);
      const profileCookie = res.cookies.get(PROFILE_COOKIE);

      expect(accessCookie?.value).toBe('access_jwt');
      expect(accessCookie?.httpOnly).toBe(true);
      expect(accessCookie?.maxAge).toBe(900);

      expect(refreshCookie?.value).toBe('refresh_jwt');
      expect(refreshCookie?.httpOnly).toBe(true);
      expect(refreshCookie?.maxAge).toBe(30 * 24 * 60 * 60);

      expect(profileCookie?.value).toBe(JSON.stringify(userProfile));
      expect(profileCookie?.httpOnly).toBe(false);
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
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('GET me parses and returns user profile from cookie', async () => {
      const profile: AuthUser = {
        id: 'usr_vip',
        email: 'vip@zentrix.io',
        name: 'VIP Trader',
        tier: 'F0',
        status: 'active'
      };

      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          cookie: `${PROFILE_COOKIE}=${encodeURIComponent(JSON.stringify(profile))}; ${ACCESS_COOKIE}=valid_token`
        }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user.id).toBe('usr_vip');
      expect(body.data.user.tier).toBe('F0');
    });

    it('GET me falls back to default authenticated user if profile cookie is absent but access token exists', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          cookie: `${ACCESS_COOKIE}=valid_jwt_token`
        }
      });

      const res = await GET(req, { params: Promise.resolve({ path: ['me'] }) });
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user.id).toBe('usr_me');
      expect(body.data.user.tier).toBe('F2');
    });

    it('GET unknown endpoint returns 404', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/unknown');
      const res = await GET(req, { params: Promise.resolve({ path: ['unknown'] }) });
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/auth/[...path]', () => {
    it('POST login calls backend /login and sets httpOnly cookies on success', async () => {
      let capturedUrl = '';
      let capturedBody: Record<string, unknown> = {};

      globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
        capturedUrl = url.toString();
        capturedBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                public_id: 'usr_login_123',
                name: 'Trader One',
                email: 'trader1@zentrix.io'
              },
              token: {
                access_token: 'jwt_access_123',
                refresh_token: 'jwt_refresh_123',
                token_type: 'Bearer',
                expires_in: 900,
                refresh_expires_in: 2592000
              }
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const req = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'trader1@zentrix.io', password: 'secretpassword' })
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['login'] }) });
      const body = await res.json();

      expect(capturedUrl).toBe(`${BACKEND_AUTH_BASE}/login`);
      expect(capturedBody).toEqual({ email: 'trader1@zentrix.io', password: 'secretpassword' });
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user.id).toBe('usr_login_123');
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe('jwt_access_123');
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe('jwt_refresh_123');
      expect(res.cookies.get(ACCESS_COOKIE)?.httpOnly).toBe(true);
    });

    it('POST login returns 401 error if upstream login fails', async () => {
      globalThis.fetch = mock(async () => {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Invalid email or password'
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const req = new NextRequest('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad@zentrix.io', password: 'wrong' })
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['login'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('AUTH_FAILED');
      expect(body.error.message).toBe('Invalid email or password');
    });

    it('POST register calls backend /register with referral_code and returns 201', async () => {
      let capturedBody: Record<string, unknown> = {};

      globalThis.fetch = mock(async (_url: string | URL | Request, init?: RequestInit) => {
        capturedBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                public_id: 'usr_new_999',
                name: 'New Trader',
                email: 'new@zentrix.io'
              },
              token: {
                access_token: 'jwt_reg_access',
                refresh_token: 'jwt_reg_refresh',
                expires_in: 900
              }
            }
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const req = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'New Trader',
          email: 'new@zentrix.io',
          password: 'password123',
          referralCode: 'REF_TEST'
        })
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['register'] }) });
      const body = await res.json();

      expect(capturedBody).toEqual({
        name: 'New Trader',
        email: 'new@zentrix.io',
        password: 'password123',
        referral_code: 'REF_TEST'
      });
      expect(res.status).toBe(201);
      expect(body.success).toBe(true);
      expect(body.data.user.id).toBe('usr_new_999');
      expect(body.data.user.referralCode).toBe('REF_TEST');
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe('jwt_reg_access');
    });

    it('POST logout calls backend /logout and clears auth cookies', async () => {
      let capturedBody: Record<string, unknown> = {};

      globalThis.fetch = mock(async (_url: string | URL | Request, init?: RequestInit) => {
        capturedBody = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      });

      const req = new NextRequest('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: {
          cookie: `${REFRESH_COOKIE}=current_refresh_token; ${ACCESS_COOKIE}=current_access_token`
        }
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['logout'] }) });
      const body = await res.json();

      expect(capturedBody).toEqual({ refresh_token: 'current_refresh_token' });
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(PROFILE_COOKIE)?.maxAge).toBe(0);
    });

    it('POST refresh returns 401 when refresh token cookie is missing', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST'
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('UNAUTHORIZED');
    });

    it('POST refresh updates cookies on successful token renewal', async () => {
      globalThis.fetch = mock(async () => {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              access_token: 'new_refreshed_access_token',
              refresh_token: 'new_refreshed_refresh_token',
              expires_in: 900
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const req = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        headers: {
          cookie: `${REFRESH_COOKIE}=old_refresh_token`
        }
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe('new_refreshed_access_token');
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe('new_refreshed_refresh_token');
    });

    it('POST refresh clears cookies and returns 401 when upstream refresh fails', async () => {
      globalThis.fetch = mock(async () => {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Refresh token has expired'
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      });

      const req = new NextRequest('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        headers: {
          cookie: `${REFRESH_COOKIE}=expired_token`
        }
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['refresh'] }) });
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('SESSION_EXPIRED');
      expect(res.cookies.get(ACCESS_COOKIE)?.maxAge).toBe(0);
      expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(0);
    });

    it('POST unknown endpoint returns 404', async () => {
      const req = new NextRequest('http://localhost:3000/api/auth/invalid-action', {
        method: 'POST'
      });

      const res = await POST(req, { params: Promise.resolve({ path: ['invalid-action'] }) });
      const body = await res.json();

      expect(res.status).toBe(404);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('NOT_FOUND');
    });
  });
});
