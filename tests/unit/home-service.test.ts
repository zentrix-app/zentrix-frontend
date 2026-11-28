import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { homeService } from '@/features/home/service';
import { ClawbackReason } from '@/config/constants';
import { Weekday } from '@/features/home/enums';
import { buildGreeting } from '@/features/home/mappers';
import { sumLotsInMonth } from '@/features/home/trade-mappers';

const TENANT = '00000000-0000-0000-0000-000000005101';
const USER = '2b7c1e4a-1111-4222-8333-444455556666';

// BFF gateway envelope around wallet-svc payloads (decimals are JSON strings)
const ok = (data: unknown) =>
  new Response(JSON.stringify({ success: true, data, message: 'ok' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });

const fail = (status: number, message: string) =>
  new Response(JSON.stringify({ success: false, error: { message, status } }), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

const analyticsF0 = {
  metrics: {
    totalVolume: '1900.8',
    totalVolumeChangePercent: '-4.5',
    actualProfit: '3240.18',
    actualProfitChangePercent: '12.4',
    accumulatedCommissionF0: '9000',
    f1MembersCount: 3,
    f2MembersCount: 7,
    availableBalance: '3240.18'
  },
  profitByExchange: [],
  volumeByExchange: [],
  commission: {
    total: '601.55',
    currency: 'USD',
    changePct: '12.4',
    today: '50.5',
    avgPerDay: '75.19',
    chartMax: '800',
    points: [
      {
        date: '27/11',
        weekday: 'fri',
        value: '551.05',
        previousDate: '27/10',
        previousValue: '0'
      },
      {
        date: '28/11',
        weekday: 'sat',
        value: '50.5',
        previousDate: '28/10',
        previousValue: '10',
        isToday: true
      }
    ]
  },
  topAgents: [
    {
      id: 'f1-a',
      name: 'Lan Tran',
      initials: 'LT',
      tone: 2,
      r1Rate: '72.5',
      lots: '12.4',
      keepAmount: '84'
    }
  ],
  split: {
    total: '1500',
    currency: 'USD',
    sampleTicket: '88812345',
    you: { amount: '450', pct: '30' },
    f1: { amount: '630', pct: '42', count: 3 },
    f2: { amount: '420', pct: '28', count: 7 }
  },
  actions: [
    { id: 'unlinked', kind: 'unlinked', count: 4, keepPct: '100' },
    {
      id: 'clawback-1',
      kind: 'clawback',
      amount: '-60',
      currency: 'USD',
      ticket: '1',
      reason: 'scalping'
    },
    { id: 'x', kind: 'unknownKind' }
  ]
};

const balance = (available: string) => ({
  id: 'w1',
  tenant_id: TENANT,
  tenant_user_id: USER,
  currency: 'USD',
  available_balance: available,
  pending_balance: '400',
  total_withdrawn: '18600',
  row_version: 3,
  status: 'ACTIVE'
});

const trade = (ticket: string, type: string, rebate: string, closeTime: string) => ({
  ticket,
  symbol: 'XAUUSD',
  lots: '1.5',
  type,
  rebateUsd: rebate,
  status: 'PROCESSED',
  closeTime,
  tradingAccountNumber: '51234567'
});

describe('HomeService maps only wallet-svc fields', () => {
  const origFetch = globalThis.fetch;
  let urls: string[] = [];
  let routes: Record<string, () => Response> = {};

  beforeEach(() => {
    urls = [];
    routes = {};
    globalThis.fetch = mock(async (input: string | URL | Request) => {
      const url = input.toString();
      urls.push(url);
      const key = Object.keys(routes).find((k) => url.includes(k));
      return key ? routes[key]() : fail(404, 'not found');
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('builds the F0 overview from analytics + balances without stand-in values', async () => {
    routes['/analytics/overview/'] = () => ok(analyticsF0);
    routes['/balances/'] = () => ok(balance('3240.18'));

    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(urls.some((u) => u.includes(`/api/wallet/analytics/overview/${TENANT}/${USER}`))).toBe(
      true
    );
    expect(urls.some((u) => u.includes(`/api/wallet/balances/${TENANT}/${USER}`))).toBe(true);
    expect(data.wallet).toEqual({
      balance: 3240.18,
      currency: 'USD',
      network: 'USDT · BEP-20',
      processing: 400,
      withdrawnTotal: 18600
    });
    expect(data.wallet.pending).toBeUndefined();
    expect(data.stats.volumeLots).toBe(1900.8);
    expect(data.stats.volumeChangePct).toBe(-4.5);
    expect(data.stats.paidTotal).toBe(1500);
    expect(data.stats.paidChangePct).toBeNull();
    expect(data.stats.membersDelta).toBeNull();
    expect(data.stats.members).toBe(10);
    expect(data.stats.volumeSeries).toEqual([]);
    expect(data.commission.total).toBe(601.55);
    expect(data.commission.points[1]).toMatchObject({
      value: 50.5,
      isToday: true
    });
    expect(data.topAgents[0]).toMatchObject({
      r1Rate: 72.5,
      lots: 12.4,
      keepAmount: 84
    });
    expect(data.split.f1).toEqual({ count: 3, amount: 630, pct: 42 });
    expect(data.actions).toEqual([
      { id: 'unlinked', kind: 'unlinked', count: 4, keepPct: 100 },
      {
        id: 'clawback-1',
        kind: 'clawback',
        amount: -60,
        currency: 'USD',
        ticket: '1',
        reason: ClawbackReason.SCALPING
      }
    ]);
    expect(data.activity).toEqual([]);
    expect(data.greeting.name).toBe('');
  });

  it('defaults to zero/empty when analytics omits optional blocks', async () => {
    routes['/analytics/overview/'] = () => ok({ metrics: {}, profitByExchange: [] });
    routes['/balances/'] = () => ok(balance('0'));

    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(data.commission).toEqual({
      total: 0,
      currency: 'USD',
      changePct: 0,
      today: 0,
      avgPerDay: 0,
      points: []
    });
    expect(data.split.total).toBe(0);
    expect(data.split.sampleTicket).toBe('');
    expect(data.topAgents).toEqual([]);
    expect(data.actions).toEqual([]);
    expect(data.stats.volumeChangePct).toBeNull();
  });

  it('propagates backend errors instead of falling back to stand-in data', async () => {
    routes['/analytics/overview/'] = () => fail(500, 'failed to get overview analytics');
    routes['/balances/'] = () => ok(balance('10'));

    await expect(homeService.getOverviewF0(TENANT, USER)).rejects.toThrow(
      'failed to get overview analytics'
    );
  });

  it('F1 reads branch split, traders and the invite action', async () => {
    routes['/analytics/overview/'] = () =>
      ok({
        metrics: {
          totalVolume: '20',
          f2MembersCount: 5,
          availableBalance: '10'
        },
        split: {
          total: '700',
          currency: 'USD',
          sampleTicket: '9',
          r2Rate: '40',
          you: { amount: '420', pct: '60' },
          traders: { amount: '280', pct: '40', count: 5 }
        },
        actions: [{ id: 'invite', kind: 'invite', code: 'ZXAB12', linkedThisMonth: 2 }]
      });
    routes['/balances/'] = () => ok(balance('10'));

    const data = await homeService.getOverviewF1(TENANT, USER);

    expect(data.split.r2Rate).toBe(40);
    expect(data.split.traders).toEqual({ count: 5, amount: 280, pct: 40 });
    expect(data.stats.traders).toBe(5);
    expect(data.stats.branchTotal).toBe(700);
    expect(data.stats.linkedThisMonth).toBe(2);
    expect(data.stats.tradersActive).toBeNull();
  });

  it('F2 with a positive balance shows no negative-balance alert and real trades', async () => {
    routes['/analytics/overview/'] = () => ok(analyticsF0);
    routes['/balances/'] = () => ok(balance('120'));
    routes['/trades/'] = () => ok([trade('88812401', 'TRADE', '28', '2026-11-27T09:42:00Z')]);

    const data = await homeService.getOverviewF2(TENANT, USER);

    expect(urls.some((u) => u.includes(`/api/wallet/trades/${TENANT}/${USER}?limit=10`))).toBe(
      true
    );
    expect(data.negativeBalance).toBeNull();
    expect(data.agent).toBeNull();
    expect(data.accounts).toEqual([]);
    expect(data.stats.withdrawnTotal).toBe(18600);
    expect(data.rebate.received).toBeUndefined();
    expect(data.rebate.clawedBack).toBeUndefined();
    expect(data.trades).toHaveLength(1);
    expect(data.trades[0]).toMatchObject({
      ticket: '88812401',
      account: '51234567',
      symbol: 'XAUUSD',
      lots: 1.5,
      rebate: 28,
      status: 'received'
    });
  });

  it('F2 negative balance is derived from the balance and the latest clawback', async () => {
    routes['/analytics/overview/'] = () => ok(analyticsF0);
    routes['/balances/'] = () => ok(balance('-6'));
    routes['/trades/'] = () =>
      ok([
        trade('88812345', 'CLAWBACK', '-56', '2026-11-27T02:05:00Z'),
        trade('88812300', 'TRADE', '50', '2026-11-26T02:05:00Z')
      ]);

    const data = await homeService.getOverviewF2(TENANT, USER);

    expect(data.negativeBalance).toEqual({
      amount: -6,
      currency: 'USD',
      ticket: '88812345'
    });
    expect(data.trades[0]).toMatchObject({
      status: 'clawback',
      symbol: undefined,
      lots: undefined,
      rebate: -56
    });
  });

  it('F2 unlinked reports no rebate and sums only this month of own trades', async () => {
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1, 12).toISOString();
    routes['/balances/'] = () => ok(balance('15'));
    routes['/trades/'] = () => ok([trade('1', 'TRADE', '0', thisMonth)]);

    const data = await homeService.getOverviewF2Unlinked(TENANT, USER);

    expect(urls.some((u) => u.includes('/analytics/overview/'))).toBe(false);
    expect(data.rebate).toBe(0);
    expect(data.available).toBe(15);
    expect(data.withdrawnTotal).toBe(18600);
    expect(data.volumeLots).toBe(1.5);
  });
});

describe('home mappers', () => {
  it('builds the greeting from the current date', () => {
    expect(buildGreeting(new Date(2026, 0, 5))).toEqual({
      name: '',
      weekday: Weekday.MON,
      date: '05/01',
      month: 1,
      previousMonth: 12
    });
  });

  it('sums lots of trades closed in the current month, skipping clawbacks', () => {
    const now = new Date(2026, 10, 28, 12);
    const items = [
      trade('1', 'TRADE', '1', new Date(2026, 10, 2).toISOString()),
      trade('2', 'CLAWBACK', '-1', new Date(2026, 10, 3).toISOString()),
      trade('3', 'TRADE', '1', new Date(2026, 9, 30).toISOString())
    ];
    expect(sumLotsInMonth(items, now)).toBe(1.5);
  });
});
