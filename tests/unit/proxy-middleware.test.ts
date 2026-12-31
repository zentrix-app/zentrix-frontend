import { describe, expect, it, mock, afterEach } from 'bun:test';
import { NextRequest } from 'next/server';
import { proxy, ACCESS_TOKEN_COOKIE, config } from '@/proxy';
import { COOKIE_NAME, defaultLocale } from '@/i18n/config';
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/generic-proxy';
import { ServiceConfig } from '@/lib/gateway/constants';

function createMockJwt(expOffset = 3600) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ sub: 'user_1', role: 'F1', exp: Math.floor(Date.now() / 1000) + expOffset })
  ).toString('base64url');
  return `${header}.${payload}.mock-signature`;
}

describe('Proxy Middleware (src/proxy.ts)', () => {
  describe('Dashboard Route Protection', () => {
    it('redirects to sign-in with redirect_url when unauthenticated on /dashboard', async () => {
      const req = new NextRequest('http://localhost:3000/dashboard');
      const res = await proxy(req);

      expect(res.status).toBe(307);
      const location = res.headers.get('location');
      expect(location).toBe('http://localhost:3000/auth/sign-in?redirect_url=%2Fdashboard');
    });

    it('redirects to sign-in with nested redirect_url when unauthenticated on /dashboard/ai-cashflow', async () => {
      const req = new NextRequest('http://localhost:3000/dashboard/ai-cashflow');
      const res = await proxy(req);

      expect(res.status).toBe(307);
      const location = res.headers.get('location');
      expect(location).toBe(
        'http://localhost:3000/auth/sign-in?redirect_url=%2Fdashboard%2Fai-cashflow'
      );
    });

    it('allows access to /dashboard when valid zentrix_access_token cookie is present', async () => {
      const validJwt = createMockJwt();
      const req = new NextRequest('http://localhost:3000/dashboard', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=${validJwt}; ${COOKIE_NAME}=en`
        }
      });
      const res = await proxy(req);

      // Should not redirect
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    });

    it('rejects dummy/dev token like "token=dev" and redirects to sign-in on /dashboard', async () => {
      const req = new NextRequest('http://localhost:3000/dashboard', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=dev; ${COOKIE_NAME}=en`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe(
        'http://localhost:3000/auth/sign-in?redirect_url=%2Fdashboard'
      );
    });

    it('silently refreshes and allows access to /dashboard when access token is missing but refresh token is present', async () => {
      const originalFetch = globalThis.fetch;
      globalThis.fetch = mock(async () => {
        return new Response(
          JSON.stringify({
            status_code: 200,
            message: 'token refreshed',
            data: {
              access_token: 'new-refreshed-access-token',
              refresh_token: 'new-refreshed-refresh-token'
            }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as unknown as typeof fetch;

      try {
        const req = new NextRequest('http://localhost:3000/dashboard', {
          headers: {
            cookie: `zentrix_refresh_token=valid-refresh-token`
          }
        });
        const res = await proxy(req);

        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
        expect(res.cookies.get(ACCESS_TOKEN_COOKIE)?.value).toBe('new-refreshed-access-token');
      } finally {
        globalThis.fetch = originalFetch;
      }
    });

    it('sets default NEXT_LOCALE cookie when authenticated user visits /dashboard without locale cookie', async () => {
      const validJwt = createMockJwt();
      const req = new NextRequest('http://localhost:3000/dashboard', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=${validJwt}`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(200);
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie).toContain(`${COOKIE_NAME}=${defaultLocale}`);
    });
  });

  describe('Root Path (/) Redirection', () => {
    it('redirects / to /auth/sign-in when unauthenticated', async () => {
      const req = new NextRequest('http://localhost:3000/');
      const res = await proxy(req);

      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/auth/sign-in');
    });

    it('redirects / to /dashboard/trades when authenticated as F1', async () => {
      const validJwt = createMockJwt();
      const req = new NextRequest('http://localhost:3000/', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=${validJwt}`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard/trades');
    });

    it('redirects / to /auth/sign-in when token is dummy "dev"', async () => {
      const req = new NextRequest('http://localhost:3000/', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=dev`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/auth/sign-in');
    });
  });

  describe('Auth Route Redirection for Authenticated Users', () => {
    it('redirects /auth/sign-in to /dashboard/trades when user is already authenticated', async () => {
      const validJwt = createMockJwt();
      const req = new NextRequest('http://localhost:3000/auth/sign-in', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=${validJwt}`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard/trades');
    });

    it('lets the SSO callback of a signed-in browser run', async () => {
      const req = new NextRequest('http://localhost:3000/auth/sso/callback?code=c&state=s', {
        headers: { cookie: `${ACCESS_TOKEN_COOKIE}=${createMockJwt()}` }
      });
      const res = await proxy(req);

      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    });

    it('does not redirect away from /auth/sign-in when token is dummy "dev"', async () => {
      const req = new NextRequest('http://localhost:3000/auth/sign-in', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=dev`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    });
  });

  describe('Locale Cookie Resolution', () => {
    it('sets default NEXT_LOCALE cookie on public routes when cookie is missing', async () => {
      const req = new NextRequest('http://localhost:3000/auth/sign-in');
      const res = await proxy(req);

      expect(res.status).toBe(200);
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie).toContain(`${COOKIE_NAME}=${defaultLocale}`);
    });

    it('resets NEXT_LOCALE to default when an invalid locale cookie is supplied', async () => {
      const req = new NextRequest('http://localhost:3000/auth/sign-in', {
        headers: {
          cookie: `${COOKIE_NAME}=fr`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(200);
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie).toContain(`${COOKIE_NAME}=${defaultLocale}`);
    });

    it('preserves valid NEXT_LOCALE cookie (e.g. en)', async () => {
      const req = new NextRequest('http://localhost:3000/auth/sign-in', {
        headers: {
          cookie: `${COOKIE_NAME}=en`
        }
      });
      const res = await proxy(req);

      expect(res.status).toBe(200);
      expect(res.headers.get('set-cookie')).toBeNull();
    });
  });

  describe('Proxy Config Matcher', () => {
    it('exports valid matcher config', () => {
      expect(config).toBeDefined();
      expect(Array.isArray(config.matcher)).toBe(true);
      expect(config.matcher.length).toBeGreaterThan(0);
    });
  });

  describe('Private BFF API Endpoint Protection', () => {
    it('returns 401 when accessing /api/wallet without token', async () => {
      const req = new NextRequest('http://localhost:3000/api/wallet/balances');
      const res = await proxy(req);
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 when accessing /api/payout without token', async () => {
      const req = new NextRequest('http://localhost:3000/api/payout/history');
      const res = await proxy(req);
      expect(res.status).toBe(401);
    });

    it('allows access to protected API when valid token is in cookie', async () => {
      const validJwt = createMockJwt();
      const req = new NextRequest('http://localhost:3000/api/wallet/balances', {
        headers: {
          cookie: `${ACCESS_TOKEN_COOKIE}=${validJwt}`
        }
      });
      const res = await proxy(req);
      expect(res.status).toBe(200);
    });

    it('allows access to protected API when valid token is in Authorization header', async () => {
      const validJwt = createMockJwt();
      const req = new NextRequest('http://localhost:3000/api/wallet/balances', {
        headers: {
          authorization: `Bearer ${validJwt}`
        }
      });
      const res = await proxy(req);
      expect(res.status).toBe(200);
    });
  });
});

describe('Generic Proxy Gateway (src/lib/gateway/generic-proxy.ts)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const testServiceConfig: ServiceConfig = {
    name: 'TEST_SERVICE',
    baseUrl: 'https://api.zentrix.internal',
    prefix: '/api/v1'
  };

  describe('Path Traversal & Sanitization', () => {
    it('rejects path segment containing relative traversal ".."', async () => {
      const handler = createProxyHandler(testServiceConfig);
      const req = new NextRequest('http://localhost:3000/api/test/..%2Fsecret');
      const context = {
        params: Promise.resolve({ path: ['..', 'secret'] })
      };

      const res = await handler(req, context);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('BAD_REQUEST');
      expect(json.error.message).toBe('Invalid path segment');
    });

    it('rejects path segment containing URL-encoded dot "%2e"', async () => {
      const handler = createProxyHandler(testServiceConfig);
      const req = new NextRequest('http://localhost:3000/api/test');
      const context = {
        params: Promise.resolve({ path: ['%2e%2e', 'secret'] })
      };

      const res = await handler(req, context);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('BAD_REQUEST');
    });

    it('rejects path segment containing slashes or backslashes', async () => {
      const handler = createProxyHandler(testServiceConfig);
      const req = new NextRequest('http://localhost:3000/api/test');
      const context = {
        params: Promise.resolve({ path: ['foo/bar', 'secret'] })
      };

      const res = await handler(req, context);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('BAD_REQUEST');
    });
  });

  describe('Upstream Request Proxying', () => {
    it('forwards valid requests to upstream with Bearer auth from cookie', async () => {
      let interceptedUrl = '';
      let interceptedAuthHeader = '';

      globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
        interceptedUrl = url.toString();
        const headers = init?.headers as Headers;
        interceptedAuthHeader = headers?.get('authorization') || '';
        return new Response(JSON.stringify({ status: 'ok', items: [1, 2, 3] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }) as unknown as typeof fetch;

      const handler = createProxyHandler(testServiceConfig);
      const req = new NextRequest('http://localhost:3000/api/test/users/list?page=1', {
        headers: {
          cookie: 'zentrix_access_token=my-secret-jwt'
        }
      });
      const context = {
        params: Promise.resolve({ path: ['users', 'list'] })
      };

      const res = await handler(req, context);
      expect(res.status).toBe(200);
      expect(interceptedUrl).toBe('https://api.zentrix.internal/api/v1/users/list?page=1');
      expect(interceptedAuthHeader).toBe('Bearer my-secret-jwt');

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.items).toEqual([1, 2, 3]);
    });

    it('returns 503 if service is not configured', async () => {
      const unconfiguredService: ServiceConfig = {
        name: 'UNCONFIGURED',
        baseUrl: ''
      };

      const handler = createProxyHandler(unconfiguredService);
      const req = new NextRequest('http://localhost:3000/api/test');
      const context = {
        params: Promise.resolve({ path: ['test'] })
      };

      const res = await handler(req, context);
      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe('SERVICE_UNAVAILABLE');
    });

    it('handles OPTIONS preflight method', async () => {
      const handler = createProxyHandler(testServiceConfig);
      const handlers = createRouteHandlers(handler);

      const res = await handlers.OPTIONS();
      expect(res.status).toBe(204);
    });
  });
});
