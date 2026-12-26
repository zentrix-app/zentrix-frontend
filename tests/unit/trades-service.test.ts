import { afterEach, beforeEach, describe, expect, it, mock, type Mock } from 'bun:test';
import { ClawbackReason } from '@/config/constants';
import { tradesService } from '@/features/trades/service';
import {
  RecipientRole,
  TradeScope,
  TradeStatus,
  TradeFetchStatus,
  type TradeFetchResult,
  type TradeView
} from '@/features/trades/types';
import { ACTIVE_TENANT } from '@/config/tenant';
import { ViewPersona } from '@/lib/view-persona';

const recipientDto = (overrides: Record<string, unknown> = {}) => ({
  id: 'r-1',
  name: 'Nguyen Van A',
  shortName: 'Van A',
  initials: 'NA',
  avatarTone: 2,
  level: 'F0',
  role: 'self',
  sharePercent: '30',
  original: '120.5',
  clawback: 0,
  ...overrides
});

const baseDto = {
  ticket: '88812345',
  symbol: 'XAUUSD',
  volume: '1.5',
  mt5Account: 'MT5-111',
  broker: 'Acme Broker',
  brokerUrl: 'https://broker.example',
  currency: 'EUR',
  status: 'partialClawback',
  closedAt: '2026-11-07T02:00:00Z',
  statementAt: '2026-11-07T03:00:00Z',
  clawback: {
    ratePercent: '25',
    amount: '10',
    reason: 'scalping',
    reference: 'CB-1',
    at: '2026-11-08T00:00:00Z'
  }
};

const VIEWER = { tenantId: 'tenant-1', tenantUserId: 'user-1' };

function unwrap(result: TradeFetchResult): TradeView {
  if (result.status !== TradeFetchStatus.OK)
    throw new Error(`expected trade, got ${result.status}`);
  return result.trade;
}

describe('TradesService.getTrade characterization', () => {
  const origFetch = globalThis.fetch;
  let payload: unknown;
  let status = 200;
  let lastUrl = '';

  beforeEach(() => {
    status = 200;
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      lastUrl = url.toString();
      return new Response(JSON.stringify({ success: true, data: payload }), {
        status,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('maps an exchange-scope trade with numeric coercion and recipients', async () => {
    payload = {
      ...baseDto,
      scope: 'exchange',
      commission: '200',
      splitRates: { r1: 65, r2: '35' },
      recipients: [recipientDto(), recipientDto({ id: 'r-2', role: 'trader', sharePercent: 70 })]
    };

    const trade = unwrap(
      await tradesService.getTrade(
        '88812345',
        { tenantId: 'tenant-1', tenantUserId: 'user-1' },
        ViewPersona.F0
      )
    );

    expect(lastUrl).toContain('/trades/tenant-1/user-1/88812345');
    expect(trade).toEqual({
      ticket: '88812345',
      symbol: 'XAUUSD',
      volume: 1.5,
      mt5Account: 'MT5-111',
      broker: 'Acme Broker',
      brokerUrl: 'https://broker.example',
      currency: 'EUR',
      status: TradeStatus.PARTIAL_CLAWBACK,
      closedAt: '2026-11-07T02:00:00Z',
      statementAt: '2026-11-07T03:00:00Z',
      clawback: {
        ratePercent: 25,
        amount: 10,
        reason: ClawbackReason.SCALPING,
        reference: 'CB-1',
        at: '2026-11-08T00:00:00Z'
      },
      scope: TradeScope.EXCHANGE,
      commission: 200,
      splitRates: { r1: 65, r2: 35 },
      recipients: [
        {
          id: 'r-1',
          name: 'Nguyen Van A',
          shortName: 'Van A',
          initials: 'NA',
          avatarTone: 2,
          level: 'F0',
          role: RecipientRole.SELF,
          sharePercent: 30,
          original: 120.5,
          clawback: 0
        },
        expect.objectContaining({ id: 'r-2', role: RecipientRole.TRADER, sharePercent: 70 })
      ]
    });
  });

  it('applies neutral defaults and never invents rates or accounts (exchange via persona f0)', async () => {
    payload = { ticket: 'T1', symbol: 'EURUSD', closedAt: 'a', statementAt: 'b' };

    const trade = unwrap(await tradesService.getTrade('T1', VIEWER, ViewPersona.F0));

    expect(trade).toMatchObject({
      scope: 'exchange',
      volume: 0,
      mt5Account: '—',
      broker: ACTIVE_TENANT.name,
      brokerUrl: null,
      currency: 'USD',
      status: 'settled',
      clawback: null,
      commission: 0,
      splitRates: { r1: null, r2: null },
      recipients: []
    });
  });

  it('maps a branch-scope trade chosen by persona f1', async () => {
    payload = {
      ...baseDto,
      clawback: null,
      branchAmount: '84',
      recipients: [recipientDto({ level: 'F1' })]
    };

    const trade = unwrap(await tradesService.getTrade('88812345', VIEWER, ViewPersona.F1));

    expect(trade).toMatchObject({
      scope: 'branch',
      branchAmount: 84,
      traderRate: null,
      clawback: null
    });
    expect(trade && 'recipients' in trade && trade.recipients).toHaveLength(1);
  });

  it('maps an own-scope trade for personas f2 and f2-unlinked, without inventing a clawback reason', async () => {
    payload = {
      ...baseDto,
      clawback: { ratePercent: 10, amount: 2, reference: 'CB-2', at: 'x' },
      rebate: '33.6',
      rebateClawback: 3,
      balanceAfterClawback: '500'
    };

    const f2 = unwrap(await tradesService.getTrade('88812345', VIEWER, ViewPersona.F2));
    const unlinked = unwrap(
      await tradesService.getTrade('88812345', VIEWER, ViewPersona.F2_UNLINKED)
    );

    expect(f2).toMatchObject({
      scope: 'own',
      rebate: 33.6,
      rebateClawback: 3,
      balanceAfterClawback: 500,
      clawback: { reason: null, ratePercent: 10, amount: 2 }
    });
    expect(unlinked?.scope).toBe(TradeScope.OWN);
  });

  it.each([
    ['https://broker.example', 'https://broker.example'],
    ['javascript:alert(1)', null],
    ['broker.example', null],
    ['', null],
    [null, null]
  ])('keeps the broker url %p only when it is http(s)', async (brokerUrl, expected) => {
    payload = { ...baseDto, brokerUrl };
    const trade = unwrap(await tradesService.getTrade('T1', VIEWER, ViewPersona.F0));
    expect(trade?.brokerUrl).toBe(expected);
  });

  it('drops a clawback reason the app does not know', async () => {
    const clawback = {
      ratePercent: 1,
      amount: 2,
      reason: 'Trade adjustment',
      reference: 'CB-3',
      at: 'x'
    };
    payload = { ...baseDto, clawback };
    const trade = unwrap(await tradesService.getTrade('T1', VIEWER, ViewPersona.F0));
    expect(trade?.clawback?.reason).toBeNull();
  });

  it('honours an explicit scope over the persona default', async () => {
    payload = { ...baseDto, scope: 'own', rebate: 1 };

    const trade = unwrap(await tradesService.getTrade('88812345', VIEWER, ViewPersona.F0));

    expect(trade?.scope).toBe(TradeScope.OWN);
  });

  it('never falls back to a seed user id when the viewer has no tenant user id', async () => {
    payload = { ...baseDto };

    await tradesService.getTrade('T9', { tenantId: 'tenant-x' }, ViewPersona.F1);

    expect(lastUrl).toMatch(/\/trades\/T9$/);
    expect(lastUrl).not.toContain('10000000-0000-0000-0000');
  });

  it('returns not-found for empty data and HTTP 404', async () => {
    payload = null;
    expect((await tradesService.getTrade('T1', VIEWER)).status).toBe(TradeFetchStatus.NOT_FOUND);

    status = 404;
    payload = { message: 'not found' };
    expect((await tradesService.getTrade('T1', VIEWER)).status).toBe(TradeFetchStatus.NOT_FOUND);
  });
});

const TENANT = 'tenant-real';
const F0_VIEWER = { tenantId: TENANT, tenantUserId: 'tu-f0-real' };
const F1_VIEWER = { tenantId: TENANT, tenantUserId: 'tu-f1-real' };
const F2_VIEWER = { tenantId: TENANT, tenantUserId: 'tu-f2-real' };
const ERROR_TICKETS: Record<string, number> = { t401: 401, t403: 403, t404: 404, t500: 500 };

function expectTrade(result: TradeFetchResult): TradeView {
  expect(result.status).toBe(TradeFetchStatus.OK);
  if (result.status !== TradeFetchStatus.OK) throw new Error('expected trade');
  return result.trade;
}

describe('TradesService & Phase 3 Integration', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/trades/')) {
        const status = ERROR_TICKETS[urlStr.split('/').pop() ?? ''];
        if (status) {
          return new Response(JSON.stringify({ success: false, error: { message: 'x', status } }), {
            status,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        if (urlStr.includes('tu-f1-real')) {
          return new Response(
            JSON.stringify({
              ticket: '88812345',
              closedAt: '2026-11-07T02:00:00Z',
              statementAt: '2026-11-07T03:00:00Z',
              symbol: 'XAUUSD',
              scope: 'branch',
              branchAmount: 700,
              traderRate: 40,
              recipients: [
                {
                  id: '2',
                  name: 'Sub IB F1',
                  shortName: 'F1',
                  initials: 'F1',
                  avatarTone: 1,
                  level: 'F1',
                  role: 'agent',
                  sharePercent: 30,
                  original: 300,
                  clawback: 60
                },
                {
                  id: '3',
                  name: 'Trader F2',
                  shortName: 'F2',
                  initials: 'F2',
                  avatarTone: 1,
                  level: 'F2',
                  role: 'trader',
                  sharePercent: 40,
                  original: 400,
                  clawback: 80
                }
              ]
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (urlStr.includes('tu-f2-real')) {
          return new Response(
            JSON.stringify({
              ticket: '88812345',
              closedAt: '2026-11-07T02:00:00Z',
              statementAt: '2026-11-07T03:00:00Z',
              symbol: 'XAUUSD',
              scope: 'own',
              rebate: 280,
              rebateClawback: 56
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            ticket: '88812345',
            closedAt: '2026-11-07T02:00:00Z',
            statementAt: '2026-11-07T03:00:00Z',
            symbol: 'XAUUSD',
            volume: 10,
            mt5Account: '51234567',
            broker: 'Exness',
            commission: 1000,
            splitRates: { r1: 70, r2: 40 },
            clawback: {
              amount: 200,
              ratePercent: 20,
              reason: 'scalping',
              reference: 'CB-9',
              at: '2026-11-08T00:00:00Z'
            },
            recipients: [
              {
                id: '1',
                name: 'Master IB F0',
                shortName: 'F0',
                initials: 'F0',
                avatarTone: 1,
                level: 'F0',
                role: 'self',
                sharePercent: 30,
                original: 300,
                clawback: 60
              },
              {
                id: '2',
                name: 'Sub IB F1',
                shortName: 'F1',
                initials: 'F1',
                avatarTone: 1,
                level: 'F1',
                role: 'agent',
                sharePercent: 30,
                original: 300,
                clawback: 60
              },
              {
                id: '3',
                name: 'Trader F2',
                shortName: 'F2',
                initials: 'F2',
                avatarTone: 1,
                level: 'F2',
                role: 'trader',
                sharePercent: 40,
                original: 400,
                clawback: 80
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/api/broker')) {
        return new Response(
          JSON.stringify([
            { id: '1', name: 'Exness', slug: 'exness', isActive: true },
            { id: '2', name: 'Binance', slug: 'binance', isActive: true }
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/api/analytics/overview')) {
        return new Response(
          JSON.stringify({
            metrics: {
              totalVolume: 3030400,
              totalVolumeChangePercent: 12.5,
              actualProfit: 141316,
              actualProfitChangePercent: 8.3,
              accumulatedCommissionF0: 250000,
              f1MembersCount: 11,
              f2MembersCount: 39
            },
            profitByExchange: [{ name: 'Binance', profit: 55400, percentage: 39.2 }],
            volumeByExchange: [{ exchange: 'binance', volume: 1200000, percent: 40 }]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({}), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('fetches F0 trade detail with full scope and recipients', async () => {
    const trade = expectTrade(await tradesService.getTrade('88812345', F0_VIEWER, ViewPersona.F0));
    if (trade.scope !== 'exchange') throw new Error('expected exchange scope');
    expect(trade.ticket).toBe('88812345');
    expect(trade.symbol).toBe('XAUUSD');
    expect(trade.recipients.length).toBe(3);
    expect(trade.commission).toBe(1000);
    expect(trade.splitRates.r1).toBe(70);
    expect(trade.splitRates.r2).toBe(40);
    expect(trade.clawback?.amount).toBe(200);
    expect(trade.clawback?.ratePercent).toBe(20);
  });

  it('fetches F1 trade detail with branch scope and upline hidden', async () => {
    const trade = expectTrade(await tradesService.getTrade('88812345', F1_VIEWER, ViewPersona.F1));
    if (trade.scope !== 'branch') throw new Error('expected branch scope');
    expect(trade.recipients.length).toBe(2);
    expect(trade.recipients.find((r) => r.level === 'F0')).toBeUndefined();
    expect(trade.branchAmount).toBe(700);
    expect(trade.traderRate).toBe(40);
  });

  it('fetches F2 trade detail with own rebate and clawback', async () => {
    const trade = expectTrade(await tradesService.getTrade('88812345', F2_VIEWER, ViewPersona.F2));
    if (trade.scope !== 'own') throw new Error('expected own scope');
    expect(trade.rebate).toBe(280);
    expect(trade.rebateClawback).toBe(56);
  });

  it('builds the path from the viewer identity and forwards auth headers', async () => {
    await tradesService.getTrade('88812345', F1_VIEWER, ViewPersona.F1, {
      headers: { Authorization: 'Bearer user-token' }
    });
    const [url, init] = (globalThis.fetch as unknown as Mock<typeof fetch>).mock.calls[0];
    expect(String(url)).toContain(`/api/wallet/trades/${TENANT}/tu-f1-real/88812345`);
    expect(String(url)).not.toContain('10000000-0000-0000-0000');
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer user-token');
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('uses the caller-scoped endpoint when the viewer has no tenant claims', async () => {
    await tradesService.getTrade('88812345', {}, ViewPersona.F0);
    const [url] = (globalThis.fetch as unknown as Mock<typeof fetch>).mock.calls[0];
    expect(String(url)).toMatch(/\/api\/wallet\/trades\/88812345$/);
  });

  it('returns unauthorized without calling the backend when there is no viewer', async () => {
    const result = await tradesService.getTrade('88812345', null, ViewPersona.F0);
    expect(result.status).toBe(TradeFetchStatus.UNAUTHORIZED);
    expect((globalThis.fetch as unknown as Mock<typeof fetch>).mock.calls.length).toBe(0);
  });

  it('maps backend failures to explicit states instead of null', async () => {
    const statusOf = async (ticket: string) =>
      (await tradesService.getTrade(ticket, F0_VIEWER, ViewPersona.F0)).status;
    expect(await statusOf('t401')).toBe(TradeFetchStatus.UNAUTHORIZED);
    expect(await statusOf('t403')).toBe(TradeFetchStatus.NOT_FOUND);
    expect(await statusOf('t404')).toBe(TradeFetchStatus.NOT_FOUND);
    expect(await statusOf('t500')).toBe(TradeFetchStatus.ERROR);
  });

  it('lists trades in the viewer scope and maps list items', async () => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      expect(urlStr).toContain(`/api/wallet/trades/${TENANT}/tu-f1-real?limit=15`);
      return new Response(
        JSON.stringify({
          success: true,
          data: [
            {
              ticket: '88812345',
              symbol: 'XAUUSD',
              lots: '1.5',
              type: 'TRADE',
              rebateUsd: '12.5',
              status: 'PROCESSED',
              closeTime: '2026-10-20T12:00:00Z',
              tradingAccountNumber: '51234567'
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as unknown as typeof fetch;

    const result = await tradesService.listTrades(F1_VIEWER, 15);
    expect(result).toEqual({
      status: TradeFetchStatus.OK,
      trades: [
        {
          ticket: '88812345',
          symbol: 'XAUUSD',
          lots: 1.5,
          type: 'TRADE',
          rebateUsd: 12.5,
          status: 'PROCESSED',
          closeTime: '2026-10-20T12:00:00Z',
          tradingAccountNumber: '51234567'
        }
      ]
    });
  });
});
