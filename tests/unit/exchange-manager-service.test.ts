import { afterEach, describe, expect, it, mock } from 'bun:test';
import { brokerService } from '@/features/exchange-manager/service';
import { periodStart } from '@/features/exchange-manager/period';

const TENANT = '00000000-0000-0000-0000-000000005101';
const USER = '2b7c1e4a-1111-4222-8333-444455556666';
const NOW = new Date(2026, 10, 28, 15, 0, 0);

const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, data, message: 'trades retrieved' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });

const trade = (ticket: string, lots: string, rebate: string, closeTime: Date) => ({
  ticket,
  symbol: 'XAUUSD',
  lots,
  type: 'TRADE',
  rebateUsd: rebate,
  status: 'PROCESSED',
  closeTime: closeTime.toISOString(),
  tradingAccountNumber: '51234567'
});

const TRADES = [
  trade('1', '1.5', '12', new Date(2026, 10, 28, 9)),
  trade('2', '0.5', '4', new Date(2026, 10, 3, 9)),
  trade('3', '2', '16', new Date(2026, 8, 15, 9)),
  trade('4', '3', '24', new Date(2026, 1, 2, 9))
];

describe('BrokerService (exchange manager) real-data paths', () => {
  const origFetch = globalThis.fetch;
  let urls: string[] = [];

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  function mockTrades(payload: unknown = TRADES) {
    urls = [];
    globalThis.fetch = mock(async (input: string | URL | Request) => {
      urls.push(input.toString());
      return ok(payload);
    }) as unknown as typeof fetch;
  }

  const load = (period: 'day' | 'month' | 'quarter' | 'year', page = 1) =>
    brokerService.getTransactions(
      'sim',
      undefined,
      period,
      '',
      page,
      50,
      undefined,
      TENANT,
      USER,
      NOW
    );

  it('sends limit/offset for the requested page to the viewer-scoped endpoint', async () => {
    mockTrades();
    await load('month', 3);
    expect(urls[0]).toContain(`/api/wallet/trades/${TENANT}/${USER}?limit=50&offset=100`);
  });

  it('applies the period on closeTime', async () => {
    mockTrades();
    expect((await load('day')).transactions.map((t) => t.id)).toEqual(['TX-1']);
    expect((await load('month')).transactions.map((t) => t.id)).toEqual(['TX-1', 'TX-2']);
    expect((await load('quarter')).transactions.map((t) => t.id)).toEqual(['TX-1', 'TX-2']);
    expect((await load('year')).transactions.map((t) => t.id)).toEqual([
      'TX-1',
      'TX-2',
      'TX-3',
      'TX-4'
    ]);
  });

  it('reports real lots as volume, with no synthetic multiplier', async () => {
    mockTrades();
    const res = await load('month');
    expect(res.transactions[0]).toMatchObject({ volume: 1.5, rebate: 12 });
    const totalLots = res.chart.reduce((sum, p) => sum + (p.volume ?? 0), 0);
    expect(totalLots).toBe(2);
  });

  it('returns an empty list (not stand-in rows) when the backend has no trades', async () => {
    mockTrades([]);
    expect(await load('year')).toEqual({ transactions: [], chart: [] });
  });

  it('metrics keep backend values: lots volume and commission points without fake volume', async () => {
    urls = [];
    globalThis.fetch = mock(async (input: string | URL | Request) => {
      urls.push(input.toString());
      return ok({
        metrics: { totalVolume: '138.5' },
        commission: {
          total: '253.12',
          points: [{ date: '28/11', value: '20.5' }]
        }
      });
    }) as unknown as typeof fetch;

    const res = await brokerService.getMetrics('sim', undefined, 'day', undefined, TENANT, USER);
    expect(urls[0]).toContain(`/api/wallet/analytics/overview/${TENANT}/${USER}`);
    expect(res.stats).toMatchObject({ volume: 138.5, rebate: 253.12 });
    expect(res.chart).toEqual([{ name: '28/11', profit: 20.5 }]);
  });

  it('computes calendar period starts', () => {
    expect(periodStart('quarter', NOW)).toEqual(new Date(2026, 9, 1));
    expect(periodStart('year', NOW)).toEqual(new Date(2026, 0, 1));
  });
});
