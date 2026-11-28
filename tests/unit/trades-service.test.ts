import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { tradesService } from '@/features/trades/service';
import { TradeFetchStatus, type TradeFetchResult, type TradeView } from '@/features/trades/types';
import { brokerService } from '@/features/exchange-manager/service';
import { analyticsService } from '@/features/overview/service';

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
                  level: 'F1',
                  role: 'F1',
                  sharePercent: 30,
                  original: 300,
                  clawback: 60
                },
                {
                  id: '3',
                  name: 'Trader F2',
                  shortName: 'F2',
                  initials: 'F2',
                  level: 'F2',
                  role: 'F2',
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
            symbol: 'XAUUSD',
            volume: 10,
            mt5Account: 'MT5-882190',
            broker: 'Exness',
            commission: 1000,
            splitRates: { r1: 70, r2: 40 },
            clawback: {
              amount: 200,
              ratePercent: 20,
              reason: 'scalping'
            },
            recipients: [
              {
                id: '1',
                name: 'Master IB F0',
                shortName: 'F0',
                initials: 'F0',
                level: 'F0',
                role: 'F0',
                sharePercent: 30,
                original: 300,
                clawback: 60
              },
              {
                id: '2',
                name: 'Sub IB F1',
                shortName: 'F1',
                initials: 'F1',
                level: 'F1',
                role: 'F1',
                sharePercent: 30,
                original: 300,
                clawback: 60
              },
              {
                id: '3',
                name: 'Trader F2',
                shortName: 'F2',
                initials: 'F2',
                level: 'F2',
                role: 'F2',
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
    }) as any;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('fetches F0 trade detail with full scope and recipients', async () => {
    const trade = expectTrade(await tradesService.getTrade('88812345', F0_VIEWER, 'f0'));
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
    const trade = expectTrade(await tradesService.getTrade('88812345', F1_VIEWER, 'f1'));
    if (trade.scope !== 'branch') throw new Error('expected branch scope');
    expect(trade.recipients.length).toBe(2);
    expect(trade.recipients.find((r) => r.level === 'F0')).toBeUndefined();
    expect(trade.branchAmount).toBe(700);
    expect(trade.traderRate).toBe(40);
  });

  it('fetches F2 trade detail with own rebate and clawback', async () => {
    const trade = expectTrade(await tradesService.getTrade('88812345', F2_VIEWER, 'f2'));
    if (trade.scope !== 'own') throw new Error('expected own scope');
    expect(trade.rebate).toBe(280);
    expect(trade.rebateClawback).toBe(56);
  });

  it('builds the path from the viewer identity and forwards auth headers', async () => {
    await tradesService.getTrade('88812345', F1_VIEWER, 'f1', {
      headers: { Authorization: 'Bearer user-token' }
    });
    const [url, init] = (globalThis.fetch as any).mock.calls[0];
    expect(String(url)).toContain(`/api/wallet/trades/${TENANT}/tu-f1-real/88812345`);
    expect(String(url)).not.toContain('10000000-0000-0000-0000');
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer user-token');
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('uses the caller-scoped endpoint when the viewer has no tenant claims', async () => {
    await tradesService.getTrade('88812345', {}, 'f0');
    const [url] = (globalThis.fetch as any).mock.calls[0];
    expect(String(url)).toMatch(/\/api\/wallet\/trades\/88812345$/);
  });

  it('returns unauthorized without calling the backend when there is no viewer', async () => {
    const result = await tradesService.getTrade('88812345', null, 'f0');
    expect(result.status).toBe(TradeFetchStatus.UNAUTHORIZED);
    expect((globalThis.fetch as any).mock.calls.length).toBe(0);
  });

  it('maps backend failures to explicit states instead of null', async () => {
    const statusOf = async (ticket: string) =>
      (await tradesService.getTrade(ticket, F0_VIEWER, 'f0')).status;
    expect(await statusOf('t401')).toBe(TradeFetchStatus.UNAUTHORIZED);
    expect(await statusOf('t403')).toBe(TradeFetchStatus.NOT_FOUND);
    expect(await statusOf('t404')).toBe(TradeFetchStatus.NOT_FOUND);
    expect(await statusOf('t500')).toBe(TradeFetchStatus.ERROR);
  });

  it('fetches brokers via BrokerService', async () => {
    const res = await brokerService.getBrokers();
    expect(res).toBeDefined();
    expect(res.brokers.length).toBeGreaterThan(0);
    const exness = res.brokers.find((b) => b.slug.toLowerCase() === 'exness');
    expect(exness).toBeDefined();
    expect(exness?.isActive).toBe(true);
  });

  it('fetches overview analytics via AnalyticsService', async () => {
    const res = await analyticsService.getOverviewAnalytics();
    expect(res).toBeDefined();
    expect(res.metrics).toBeDefined();
    expect(res.metrics.totalVolume).toBeGreaterThan(0);
    expect(res.profitByExchange).toBeDefined();
    expect(res.volumeByExchange).toBeDefined();
  });
});
