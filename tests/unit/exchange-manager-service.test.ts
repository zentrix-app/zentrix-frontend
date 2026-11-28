import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { brokerService } from '@/features/exchange-manager/service';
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

const walletTree = {
  viewer: { id: VIEWER_ID, user_name: 'Master IB', user_email: 'f0@zentrix.io', role: 'F0' },
  downlines: [
    {
      id: F1_ID,
      user_name: '',
      user_email: 'f1@zentrix.io',
      role: 'F1',
      parent_tenant_user_id: VIEWER_ID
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
          accountsCount: 1,
          volumeWeekly: '$0',
          commissionRate: '40%'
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

      const res = await brokerService.getTree(
        'exness',
        undefined,
        undefined,
        'tenant-1',
        VIEWER_ID
      );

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
          rebateRate: 100,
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
          rebateRate: 40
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

      const res = await brokerService.getTree('exness');

      expect(res.nodes.map((n) => [n.type, n.rebateRate])).toEqual([
        [Tier.F0, 100],
        [Tier.F1, 40]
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

      const res = await brokerService.getTree('exness', 'a');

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
      expect(await brokerService.getTree(null)).toEqual({ nodes: [], edges: [] });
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

    it('derives stats and chart from the analytics overview (wrapped or bare)', async () => {
      const expected = {
        stats: { volume: 125000.5, rebate: 840, label: 'Total Volume & Commission' },
        chart: [
          { name: '2026-03-14', volume: 100, profit: 10 },
          { name: '2026-03-15', volume: 255, profit: 25.5 }
        ]
      };

      mockRoutes([
        ['/api/wallet/analytics/overview/', () => json({ success: true, data: overview })]
      ]);
      expect(await brokerService.getMetrics('exness', undefined, Period.DAY)).toEqual(expected);

      mockRoutes([['/api/wallet/analytics/overview/', () => json(overview)]]);
      expect(await brokerService.getMetrics('exness', undefined, Period.DAY)).toEqual(expected);
    });

    it('returns an empty chart when commission points are missing', async () => {
      mockRoutes([
        ['/api/wallet/analytics/overview/', () => json({ metrics: { totalVolume: 5 } })]
      ]);

      expect(await brokerService.getMetrics('exness', undefined, Period.DAY)).toEqual({
        stats: { volume: 5, rebate: 0, label: 'Total Volume & Commission' },
        chart: []
      });
    });

    it('falls back to legacy metrics, then to the empty state', async () => {
      const legacy = {
        stats: { volume: 9, rebate: 3, label: 'Legacy' },
        chart: [{ name: 'Mon', volume: 1, profit: 2 }]
      };
      const calls = mockRoutes([
        ['/api/wallet/analytics/overview/', failure],
        ['/api/broker/users/metrics', () => json(legacy)]
      ]);

      expect(await brokerService.getMetrics('exness', 'node-1', Period.MONTH)).toEqual(legacy);
      expect(calls[1]).toBe(
        '/api/broker/users/metrics?period=month&brokerSlug=exness&nodeId=node-1'
      );

      mockRoutes([]);
      expect(await brokerService.getMetrics('exness', undefined, Period.DAY)).toEqual({
        stats: { volume: 0, rebate: 0, label: 'No Data' },
        chart: []
      });
    });
  });

  describe('getTransactions', () => {
    const route = (): [string, RouteHandler][] => [
      ['/api/wallet/trades/', () => json({ data: trades })]
    ];

    it('maps trades to transactions and aggregates a per-day chart', async () => {
      mockRoutes(route());

      const res = await brokerService.getTransactions('exness', undefined, Period.DAY);

      expect(res.transactions).toEqual([
        {
          id: 'TX-1001',
          userId: '882190',
          userLabel: 'Trader (882190)',
          volume: 2000,
          rebate: 12.5,
          createdAt: '2026-03-15',
          quarter: 'Q1',
          month: 'Mar',
          year: 2026
        },
        expect.objectContaining({
          id: 'TX-1002',
          volume: 1000,
          rebate: 7.5,
          createdAt: '2026-03-15'
        }),
        {
          id: 'TX-1003',
          userId: 'MT5',
          userLabel: 'Trader F2',
          volume: 0,
          rebate: 0,
          createdAt: '2026-08-02',
          quarter: 'Q3',
          month: 'Aug',
          year: 2026
        }
      ]);
      expect(res.chart).toEqual([
        { name: '2026-03-15', volume: 3000, profit: 20 },
        { name: '2026-08-02', volume: 0, profit: 0 }
      ]);
    });

    it('filters by node (id or label) and by search text', async () => {
      mockRoutes(route());
      const byNode = await brokerService.getTransactions('exness', '991204', Period.DAY);
      expect(byNode.transactions.map((t) => t.id)).toEqual(['TX-1002']);

      mockRoutes(route());
      const bySearch = await brokerService.getTransactions(
        'exness',
        undefined,
        Period.DAY,
        '  tx-1003 '
      );
      expect(bySearch.transactions.map((t) => t.id)).toEqual(['TX-1003']);
      expect(bySearch.chart).toEqual([{ name: '2026-08-02', volume: 0, profit: 0 }]);
    });

    it('falls back to the legacy rebates endpoint with pagination params', async () => {
      const legacy = {
        transactions: [
          {
            id: 'TX-9',
            userId: 'u',
            userLabel: 'Trader',
            volume: 1,
            rebate: 1,
            createdAt: '2026-01-01',
            quarter: 'Q1',
            month: 'Jan',
            year: 2026
          }
        ],
        chart: [{ name: '2026-01-01', volume: 1, profit: 1 }]
      };
      const calls = mockRoutes([
        ['/api/wallet/trades/', () => json({ data: [] })],
        ['/api/broker/rebates', () => json(legacy)]
      ]);

      const res = await brokerService.getTransactions('exness', 'n1', Period.MONTH, 'abc', 2, 5);

      expect(res).toEqual(legacy);
      expect(calls[1]).toBe(
        '/api/broker/rebates?period=month&page=2&limit=5&brokerSlug=exness&nodeId=n1&search=abc'
      );
    });

    it('returns empty results when every source fails', async () => {
      mockRoutes([]);
      expect(await brokerService.getTransactions('exness', undefined, Period.DAY)).toEqual({
        transactions: [],
        chart: []
      });
    });
  });
});
