import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/[...path]/route';
import { startSSOLogin, verifySSOCallback } from '@/features/auth/sso-flow';

const ORIGIN = 'http://localhost:3000';
const ISSUER = 'https://id.broker.example/realms/a';
const env = process.env as Record<string, string | undefined>;
const savedNodeEnv = env.NODE_ENV;
const scope = globalThis as unknown as Record<string, unknown>;
const saved = { fetch: scope.fetch, window: scope.window, sessionStorage: scope.sessionStorage };

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

let sent: Record<string, unknown>[] = [];
let location: { origin: string; href: string };

function answerWith(body: unknown, status = 200) {
  scope.fetch = mock(async (_url: string, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)));
    return reply(body, status);
  });
}

beforeEach(() => {
  sent = [];
  location = { origin: ORIGIN, href: 'start' };
  scope.window = { location };
  scope.sessionStorage = { getItem: () => 'x', setItem: () => {}, removeItem: () => {} };
});

afterEach(() => {
  Object.assign(scope, saved);
  if (saved.window === undefined) delete scope.window;
  if (saved.sessionStorage === undefined) delete scope.sessionStorage;
  env.NODE_ENV = savedNodeEnv;
});

describe('SSO issuer', () => {
  it.each([
    [ISSUER, ISSUER],
    [null, undefined]
  ])('the callback page sends iss %s to the BFF', async (iss, expected) => {
    answerWith({ success: true, data: {} });
    await verifySSOCallback('c', 's', iss);
    expect(sent[0].iss).toBe(expected as string);
    expect('iss' in sent[0]).toBe(iss !== null);
  });

  it.each([ISSUER, undefined])('the BFF forwards iss %s unchanged to auth-svc', async (iss) => {
    answerWith({ message: 'stop here' }, 401);
    const req = new NextRequest(`${ORIGIN}/api/auth/sso/callback`, {
      method: 'POST',
      headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ code: 'c', state: 's', login_ticket: 'l', iss })
    });
    await POST(req, { params: Promise.resolve({ path: ['sso', 'callback'] }) });
    expect(sent[0].iss).toBe(iss as string);
    expect('iss' in sent[0]).toBe(iss !== undefined);
  });
});

describe('SSO return path', () => {
  it.each([
    ['/dashboard/network?node=a', '/dashboard/network?node=a'],
    ['//evil.example.com', '/dashboard/trades'],
    ['https://evil.example.com', '/dashboard/trades']
  ])('opens %s as %s after the round trip', async (asked, opened) => {
    const store = new Map<string, string>();
    scope.sessionStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key)
    };
    answerWith({ success: true, data: { authorization_url: ISSUER, login_ticket: 'lt' } });
    await startSSOLogin(asked);
    // "Try again" on the callback page starts over without a target
    await startSSOLogin();
    expect(await verifySSOCallback('c', 's')).toBe(opened);
    expect(store.size).toBe(0);
  });
});

describe('SSO authorization URL', () => {
  const login = async (url: string, nodeEnv: string) => {
    env.NODE_ENV = nodeEnv;
    answerWith({ success: true, data: { authorization_url: url, login_ticket: 'lt' } });
    await startSSOLogin('/dashboard/wallet').catch(() => null);
    return location.href;
  };

  it.each([
    'javascript:alert(1)',
    'data:text/html,x',
    'http://id.broker.example/auth',
    'http://localhost.evil.com/auth',
    '//evil.com',
    '/relative'
  ])('never navigates to %s', async (url) => {
    expect(await login(url, 'development')).toBe('start');
    expect(await login(url, 'production')).toBe('start');
  });

  it('allows https always and local http only in development', async () => {
    expect(await login(`${ISSUER}/auth`, 'production')).toBe(`${ISSUER}/auth`);
    location.href = 'start';
    expect(await login('http://localhost:9000/auth', 'production')).toBe('start');
    expect(await login('http://localhost:9000/auth', 'development')).toBe(
      'http://localhost:9000/auth'
    );
  });
});
