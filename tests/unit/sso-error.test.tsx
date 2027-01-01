import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import en from '@/locales/en/auth.json';
import vi from '@/locales/vi/auth.json';
import { reasonFromOAuthError, SsoErrorReason, ssoReasonOf } from '@/features/auth/sso-error';
import { startSSOLogin, verifySSOCallback } from '@/features/auth/sso-flow';

const scope = globalThis as unknown as Record<string, unknown>;
const saved = { fetch: scope.fetch, window: scope.window, sessionStorage: scope.sessionStorage };

beforeEach(() => {
  scope.window = { location: { origin: 'http://localhost:3000', href: 'start' } };
  scope.sessionStorage = { getItem: () => 'x', setItem: () => {}, removeItem: () => {} };
});

afterEach(() => {
  Object.assign(scope, saved);
  if (saved.window === undefined) delete scope.window;
  if (saved.sessionStorage === undefined) delete scope.sessionStorage;
});

const SERVER_TEXT = 'pq: relation "users" does not exist';
const failWith = (status: number) => {
  scope.fetch = mock(
    async () =>
      new Response(JSON.stringify({ success: false, error: { message: SERVER_TEXT, status } }), {
        status
      })
  );
};
const caught = (request: Promise<unknown>) => request.then(() => null).catch((err: Error) => err);

describe('SSO failure reasons', () => {
  it.each([
    [400, SsoErrorReason.EXPIRED],
    [401, SsoErrorReason.EXPIRED],
    [403, SsoErrorReason.REFUSED],
    [429, SsoErrorReason.RATE_LIMITED],
    [502, SsoErrorReason.UNAVAILABLE]
  ])('maps %d to %s without the server text', async (status, reason) => {
    failWith(status);
    for (const err of [
      await caught(startSSOLogin('/dashboard/trades')),
      await caught(verifySSOCallback('c', 's'))
    ]) {
      expect(ssoReasonOf(err)).toBe(reason);
      expect(err?.message).not.toContain(SERVER_TEXT);
    }
  });

  it('reports a linked email only when the broker has confirmed the person', async () => {
    failWith(409);
    expect(ssoReasonOf(await caught(startSSOLogin()))).toBe(SsoErrorReason.FAILED);
    const err = await caught(verifySSOCallback('c', 's'));
    expect(ssoReasonOf(err)).toBe(SsoErrorReason.ALREADY_LINKED);
    expect(err?.message).not.toContain(SERVER_TEXT);
  });

  it('treats a network failure as unavailable', async () => {
    scope.fetch = mock(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(ssoReasonOf(await caught(verifySSOCallback('c', 's')))).toBe(SsoErrorReason.UNAVAILABLE);
  });

  it('reads broker errors as a known reason only', () => {
    expect(reasonFromOAuthError('access_denied')).toBe(SsoErrorReason.CANCELLED);
    expect(reasonFromOAuthError('Call +1 555 to unlock')).toBe(SsoErrorReason.FAILED);
    expect(ssoReasonOf(new Error(SERVER_TEXT))).toBe(SsoErrorReason.FAILED);
  });

  it('has a text for every reason in both languages', () => {
    const reasons = Object.values(SsoErrorReason).toSorted();
    expect(Object.keys(vi.auth.ssoErrors).toSorted()).toEqual(reasons);
    expect(Object.keys(en.auth.ssoErrors).toSorted()).toEqual(reasons);
  });
});
