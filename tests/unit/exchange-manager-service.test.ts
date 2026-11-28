import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { brokerService } from '@/features/exchange-manager/service';
import { periodStart } from '@/features/exchange-manager/period';
import { Period, Tier } from '@/features/exchange-manager/types';

type RouteHandler = () => Response;

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
const failure = (): Response => json({ message: 'boom' }, 500);

/** Routes are matched in insertion order by pathname prefix; unmatched calls fail with 500. */
function mockRoutes(routes: [prefix: string, handler: RouteHandler][]): string[] {
  const calls: string[] = [];
  globalThis.fetch = mock(async (input: string | URL | Request) => {
    const url = new URL(input.toString());
    calls.push(`${url.pathname}${url.search}`);
    const match = routes.find(([prefix]) => url.pathname.startsWith(prefix));
    return match ? match[1]() : failure();
  }) as unknown as typeof fetch;
  return calls;
}

const VIEWER_ID = '10000000-0000-0000-0000-000000000001';
const F1_ID = '10000000-0000-0000-0000-000000000002';
const F2_ID = '10000000-0000-0000-0000-000000000003';
const SCOPE = { tenantId: 'tenant-1', tenantUserId: VIEWER_ID };
const END_OF_2026 = new Date(2026, 11, 31, 23, 0, 0);

const walletTree = {
  viewer: { id: VIEWER_ID, user_name: 'Master IB', user_email: 'f0@zentrix.io', role: 'F0' },
  downlines: [
    {
      id: F1_ID,
      user_name: '',
      user_email: 'f1@zentrix.io',
      role: 'F1',
      parent_tenant_user_id: VIEWER_ID,
      rebate_rate: '70'
    },
    {
      id: F2_ID,
      user_name: 'Trader Long',
      user_email: 'f2@zentrix.io',
      role: 'F2',
      parent_tenant_user_id: F1_ID
    }
  ]
};

const trades = [
  {
    ticket: 1001,
    tradingAccountNumber: '882190',
    closeTime: '2026-03-15T12:00:00Z',
    rebateUsd: '12.5',
    lots: '2'
  },
  {
    ticket: '1002',
    tradingAccountNumber: '991204',
    closeTime: '2026-03-15T15:00:00Z',
    rebateUsd: 7.5,
    lots: 1
  },
  { ticket: 1003, closeTime: '2026-08-02T12:00:00Z', rebateUsd: null, lots: null }
];

describe('brokerService characterization', () => {
  const origFetch = globalThis.fetch;
  beforeEach(() => {
    globalThis.fetch = origFetch;
  });
  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  describe('getBrokers', () => {
    it('maps active brokers to exchange cards', async () => {
      mockRoutes([
        [
          '/api/broker',
          () =>
            json([
              { brokerId: 'b1', name: 'exness', slug: 'exness', isActive: true, wallets: [] },
              { name: 'Binance', slug: 'binance', isActive: false }
            ])
        ]
      ]);

      const res = await brokerService.getBrokers();

      expect(res.brokers).toHaveLength(2);
      expect(res.exchangesCards).toEqual([
        {
          id: 'exness',
          name: 'exness',
          logo: 'E',
          bgColor: 'from-primary/10 to-primary/5',
          accentColor: 'text-primary border-primary/30 shadow-primary/10',
          status: 'active',
          accountsCount: null,
          volumeWeekly: '—',
          commissionRate: '—'
        },
        expect.objectContaining({ id: 'binance', logo: 'B', status: 'none' })
      ]);
    });

    it('returns empty collections for an empty list or a failing request', async () => {
      mockRoutes([['/api/broker', () => json([])]]);
      expect(await brokerService.getBrokers()).toEqual({ brokers: [], exchangesCards: [] });

      mockRoutes([['/api/broker', failure]]);
      expect(await brokerService.getBrokers()).toEqual({ brokers: [], exchangesCards: [] });
    });
  });

  describe('getTree', () => {
    it('builds nodes and edges from the wallet tree endpoint', async () => {
      const calls = mockRoutes([
        ['/api/wallet/tree/', () => json({ success: true, data: walletTree })]
      ]);

      const res = await brokerService.getTree('exness', undefined, undefined, SCOPE);

      expect(calls[0]).toBe(`/api/wallet/tree/tenant-1/${VIEWER_ID}`);
      expect(res.nodes).toEqual([
        {
          id: VIEWER_ID,
          label: 'Master IB',
          email: 'f0@zentrix.io',
          type: 'F0',
          tier: 'F0',
          tierLabel: 'F0',
          volume: 0,
          rebateRate: undefined,
          walletAddress: null
        },
        {
          id: F1_ID,
          label: 'f1@zentrix.io',
          email: 'f1@zentrix.io',
          type: 'F1',
          tier: 'F1',
          tierLabel: 'F1',
          volume: 0,
          parentId: VIEWER_ID,
          rebateRate: 70,
          walletAddress: null
        },
        expect.objectContaining({
          id: F2_ID,
          label: 'Trader Long',
          type: 'F2',
          parentId: F1_ID,
          rebateRate: undefined
        })
      ]);
      expect(res.edges).toEqual([
        { id: `edge-${VIEWER_ID}-${F1_ID}`, source: VIEWER_ID, target: F1_ID },
        { id: `edge-${F1_ID}-${F2_ID}`, source: F1_ID, target: F2_ID }
      ]);
    });

    it('defaults a missing role to F0 for the viewer and F1 for downlines', async () => {
      mockRoutes([
        [
          '/api/wallet/tree/',
          () =>
            json({
              viewer: { id: 'v', user_email: 'v@x.io' },
              downlines: [{ id: 'd', user_email: 'd@x.io', parent_tenant_user_id: 'v' }]
            })
        ]
      ]);

      const res = await brokerService.getTree('exness', undefined, undefined, SCOPE);

      expect(res.nodes.map((n) => [n.type, n.rebateRate])).toEqual([
        [Tier.F0, undefined],
        [Tier.F1, undefined]
      ]);
    });

    it('falls back to the legacy tree endpoint when the wallet tree fails', async () => {
      const calls = mockRoutes([
        ['/api/wallet/tree/', failure],
        [
          '/api/broker/users/tree',
          () =>
            json({
              nodes: [
                { id: 'a', email: 'a@x.io', tier: 'F1', rebateRate: 70, walletAddress: null },
                { id: 'b', email: 'b@x.io', tier: 'F2', rebateRate: 40, walletAddress: '0x1' }
              ],
              edges: [{ source: 'a', target: 'b' }]
            })
        ]
      ]);

      const res = await brokerService.getTree('exness', 'a', undefined, SCOPE);

      expect(calls[1]).toBe('/api/broker/users/tree?brokerSlug=exness&parentId=a');
      expect(res.edges).toEqual([{ id: 'edge-a-b', source: 'a', target: 'b' }]);
      expect(res.nodes).toEqual([
        expect.objectContaining({
          id: 'a',
          label: 'a@x.io',
          type: 'F1',
          tierLabel: 'F1',
          volume: 0,
          parentId: undefined
        }),
        expect.objectContaining({ id: 'b', type: 'F2', parentId: 'a', walletAddress: '0x1' })
      ]);
    });

    it('returns an empty tree when every source fails', async () => {
      mockRoutes([]);
      expect(await brokerService.getTree(null, undefined, undefined, SCOPE)).toEqual({
        nodes: [],
        edges: []
      });
    });
  });

  describe('getMetrics', () => {
    const overview = {
      metrics: { totalVolume: '125000.5' },
      commission: {
        total: 840,
        points: [
          { date: '2026-03-14', value: 10 },
          { date: '2026-03-15', value: '25.5' }
        ]
      }
    };

    const loadMetrics = () =>
      brokerService.getMetrics('exness', undefined, Period.DAY, undefined, SCOPE);

    it('derives stats and chart from the analytics overview (wrapped or bare)', async () => {
      const expected = {
        stats: { volume: 125000.5, rebate: 840, label: 'Total Volume & Commission' },
        chart: [
          { name: '2026-03-14', profit: 10 },
          { name: '2026-03-15', profit: 25.5 }
        ]
      };

      mockRoutes([
        ['/api/wallet/analytics/overview/', () => json({ success: true, data: overview })]
      ]);
      expect(await loadMetrics()).toEqual(expected);

      mockRoutes([['/api/wallet/analytics/overview/', () => json(overview)]]);
      expect(await loadMetrics()).toEqual(expected);
    });

    it('returns an empty chart when commission points are missing', async () => {
      mockRoutes([
        ['/api/wallet/analytics/overview/', () => json({ metrics: { totalVolume: 5 } })]
      ]);

      expect(await loadMetrics()).toEqual({
        stats: { volume: 5, rebate: 0, label: 'Total Volume & Commission' },
        chart: []
      });
    });

    it('surfaces backend failures instead of a zero state', async () => {
      mockRoutes([]);
      await expect(loadMetrics()).rejects.toThrow();
    });
  });

  describe('getTransactions', () => {
    const route = (): [string, RouteHandler][] => [
      ['/api/wallet/trades/', () => json({ data: trades })]
    ];

    const load = (nodeId?: string, search?: string, page = 1, limit = 20) =>
      brokerService.getTransactions(
        'exness',
        nodeId,
        Period.YEAR,
        search,
        page,
        limit,
        undefined,
        SCOPE,
        END_OF_2026
      );

    it('maps trades to transactions and aggregates a per-day chart', async () => {
      mockRoutes(route());

      const res = await load();

      expect(res.transactions).toEqual([
        {
          id: 'TX-1001',
          userId: '882190',
          userLabel: 'Trader (882190)',
          volume: 2,
          rebate: 12.5,
          createdAt: '2026-03-15',
          quarter: 'Q1',
          month: 'Mar',
          year: 2026
        },
        expect.objectContaining({
          id: 'TX-1002',
          volume: 1,
          rebate: 7.5,
          createdAt: '2026-03-15'
        }),
        {
          id: 'TX-1003',
          userId: '',
          userLabel: 'Trader',
          volume: 0,
          rebate: 0,
          createdAt: '2026-08-02',
          quarter: 'Q3',
          month: 'Aug',
          year: 2026
        }
      ]);
      expect(res.chart).toEqual([
        { name: '2026-03-15', volume: 3, profit: 20 },
        { name: '2026-08-02', volume: 0, profit: 0 }
      ]);
    });

    it('filters by node (id or label) and by search text', async () => {
      mockRoutes(route());
      const byNode = await load('991204');
      expect(byNode.transactions.map((t) => t.id)).toEqual(['TX-1002']);

      mockRoutes(route());
      const bySearch = await load(undefined, '  tx-1003 ');
      expect(bySearch.transactions.map((t) => t.id)).toEqual(['TX-1003']);
      expect(bySearch.chart).toEqual([{ name: '2026-08-02', volume: 0, profit: 0 }]);
    });

    it('requests the page via limit/offset and never falls back to legacy rebates', async () => {
      const calls = mockRoutes([['/api/wallet/trades/', () => json({ data: [] })]]);

      expect(await load('n1', 'abc', 2, 5)).toEqual({ transactions: [], chart: [] });
      expect(calls).toEqual([`/api/wallet/trades/tenant-1/${VIEWER_ID}?limit=5&offset=5`]);
    });

    it('surfaces backend failures instead of an empty list', async () => {
      mockRoutes([]);
      await expect(load()).rejects.toThrow();
    });
  });
});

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

  const load = (period: Period, page = 1) =>
    brokerService.getTransactions(
      'sim',
      undefined,
      period,
      '',
      page,
      50,
      undefined,
      { tenantId: TENANT, tenantUserId: USER },
      NOW
    );

  it('sends limit/offset for the requested page to the viewer-scoped endpoint', async () => {
    mockTrades();
    await load(Period.MONTH, 3);
    expect(urls[0]).toContain(`/api/wallet/trades/${TENANT}/${USER}?limit=50&offset=100`);
  });

  it('applies the period on closeTime', async () => {
    mockTrades();
    expect((await load(Period.DAY)).transactions.map((t) => t.id)).toEqual(['TX-1']);
    expect((await load(Period.MONTH)).transactions.map((t) => t.id)).toEqual(['TX-1', 'TX-2']);
    expect((await load(Period.QUARTER)).transactions.map((t) => t.id)).toEqual(['TX-1', 'TX-2']);
    expect((await load(Period.YEAR)).transactions.map((t) => t.id)).toEqual([
      'TX-1',
      'TX-2',
      'TX-3',
      'TX-4'
    ]);
  });

  it('reports real lots as volume, with no synthetic multiplier', async () => {
    mockTrades();
    const res = await load(Period.MONTH);
    expect(res.transactions[0]).toMatchObject({ volume: 1.5, rebate: 12 });
    const totalLots = res.chart.reduce((sum, p) => sum + (p.volume ?? 0), 0);
    expect(totalLots).toBe(2);
  });

  it('returns an empty list (not stand-in rows) when the backend has no trades', async () => {
    mockTrades([]);
    expect(await load(Period.YEAR)).toEqual({ transactions: [], chart: [] });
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

    const res = await brokerService.getMetrics('sim', undefined, Period.DAY, undefined, {
      tenantId: TENANT,
      tenantUserId: USER
    });
    expect(urls[0]).toContain(`/api/wallet/analytics/overview/${TENANT}/${USER}`);
    expect(res.stats).toMatchObject({ volume: 138.5, rebate: 253.12 });
    expect(res.chart).toEqual([{ name: '28/11', profit: 20.5 }]);
  });

  it('computes calendar period starts', () => {
    expect(periodStart(Period.QUARTER, NOW)).toEqual(new Date(2026, 9, 1));
    expect(periodStart(Period.YEAR, NOW)).toEqual(new Date(2026, 0, 1));
  });
});
