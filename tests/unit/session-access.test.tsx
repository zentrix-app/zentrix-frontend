import React from 'react';
import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { TradeFetchStatus } from '@/features/trades/types';
import { SessionAccess } from '@/lib/auth/session-access';

let token: string | undefined;
mock.module('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'zentrix_access_token' && token ? { name, value: token } : undefined,
    getAll: () => []
  }),
  headers: async () => new Headers()
}));
mock.module('next-intl/server', () => ({
  getTranslations: async () => (key: string) => key,
  getLocale: async () => 'en'
}));

const { getServerSessionAccess } = await import('@/lib/auth/session-access.server');
const { default: DashboardLayout } = await import('@/app/dashboard/layout');
const { SessionBlocked } = await import('@/components/layout/session-blocked');
const { SessionGate } = await import('@/components/layout/session-gate');
const { default: TradesPage } = await import('@/app/dashboard/trades/page');
const { tradesService } = await import('@/features/trades/service');

const realFetch = globalThis.fetch;
const enc = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = `${enc({ alg: 'HS256' })}.${enc({
  user_id: 1,
  role: 'F1',
  tenant_id: 't',
  tenant_user_id: 'u',
  token_type: 'access',
  exp: Math.floor(Date.now() / 1000) + 600
})}.sig`;

const answer = (status: number) => {
  globalThis.fetch = mock(
    async () => new Response(JSON.stringify({ data: {} }), { status })
  ) as unknown as typeof fetch;
};

afterEach(() => {
  globalThis.fetch = realFetch;
  token = undefined;
  mock.restore();
});

const layout = async () =>
  (await DashboardLayout({ children: 'secret page' })) as React.ReactElement<
    Record<string, unknown>
  >;

describe('dashboard of a refused session', () => {
  it.each([
    [403, SessionAccess.LOCKED],
    [401, SessionAccess.ENDED]
  ])('answers a %d with the %s screen and no page', async (status, access) => {
    token = jwt;
    answer(status);
    expect(await getServerSessionAccess()).toBe(access);
    const element = await layout();
    expect(element.type).toBe(SessionBlocked);
    expect(element.props).toEqual({ access });
  });

  it('stays open for an active member and during an auth-svc outage', async () => {
    token = jwt;
    for (const status of [200, 500]) {
      answer(status);
      expect((await layout()).type).toBe(SessionGate);
    }
    globalThis.fetch = mock(async () => {
      throw new Error('down');
    }) as unknown as typeof fetch;
    expect((await layout()).type).toBe(SessionGate);
  });

  it('never redirects a token that has not expired to sign-in, which would loop', async () => {
    answer(200);
    spyOn(tradesService, 'listTrades').mockResolvedValue({ status: TradeFetchStatus.UNAUTHORIZED });
    token = jwt;
    await expect(TradesPage({})).rejects.toMatchObject({ digest: 'API_ERROR_401' });
    token = undefined;
    await expect(TradesPage({})).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_REDIRECT')
    });
  });
});
