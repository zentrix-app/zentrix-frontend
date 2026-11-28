import { afterEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { createProxyHandler, isDevAutoAuthEnabled } from '@/lib/gateway/generic-proxy';

const env = process.env as Record<string, string | undefined>;
const ORIGINAL = {
  NODE_ENV: env.NODE_ENV,
  ENABLE_DEV_AUTO_AUTH: env.ENABLE_DEV_AUTO_AUTH,
  SIM_ADMIN_PASSWORD: env.SIM_ADMIN_PASSWORD
};

function setEnv(values: Partial<typeof ORIGINAL>) {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
}

const handler = createProxyHandler({
  name: 'TEST',
  baseUrl: 'https://svc.test',
  prefix: '/api/v1'
});
const anonymousRequest = () => new NextRequest('http://localhost:3000/api/test/items');
const context = { params: Promise.resolve({ path: ['items'] }) };

function recordFetch() {
  const calls: { url: string; auth: string | null }[] = [];
  globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: url.toString(), auth: new Headers(init?.headers).get('authorization') });
    const body = url.toString().endsWith('/auth/admin/login')
      ? { data: { access_token: 'dev-admin-token' } }
      : { status_code: 200, data: [] };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }) as unknown as typeof fetch;
  return calls;
}

describe('Dev admin auto-auth (generic proxy)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    setEnv(ORIGINAL);
  });

  it('is always off in production, even when the flag is set', () => {
    setEnv({ NODE_ENV: 'production', ENABLE_DEV_AUTO_AUTH: 'true' });
    expect(isDevAutoAuthEnabled()).toBe(false);
    setEnv({ NODE_ENV: 'development', ENABLE_DEV_AUTO_AUTH: undefined });
    expect(isDevAutoAuthEnabled()).toBe(false);
    setEnv({ NODE_ENV: 'development', ENABLE_DEV_AUTO_AUTH: 'true' });
    expect(isDevAutoAuthEnabled()).toBe(true);
  });

  it('never logs in as the dev admin in production', async () => {
    setEnv({ NODE_ENV: 'production', ENABLE_DEV_AUTO_AUTH: 'true', SIM_ADMIN_PASSWORD: 'pw' });
    const calls = recordFetch();

    await handler(anonymousRequest(), context);

    expect(calls.some((c) => c.url.includes('/admin/login'))).toBe(false);
    expect(calls.every((c) => c.auth === null)).toBe(true);
  });

  it('injects a dev admin token for anonymous requests in development', async () => {
    setEnv({ NODE_ENV: 'development', ENABLE_DEV_AUTO_AUTH: 'true', SIM_ADMIN_PASSWORD: 'pw' });
    const calls = recordFetch();

    await handler(anonymousRequest(), context);

    expect(calls[0]?.url).toEndWith('/api/v1/auth/admin/login');
    expect(calls.at(-1)).toEqual({
      url: 'https://svc.test/api/v1/items',
      auth: 'Bearer dev-admin-token'
    });
  });
});
