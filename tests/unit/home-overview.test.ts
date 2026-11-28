import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { Weekday } from '@/features/home/enums';
import { homeService } from '@/features/home/service';

const ORIG_FETCH = globalThis.fetch;
const OVERVIEW_FIXTURE = {
  userName: 'Minh Anh',
  metrics: {
    totalVolume: '1250.5',
    actualProfit: 1000,
    availableBalance: 250.75,
    totalWithdrawn: 40,
    volumeChangePct: 3.2,
    paidChangePct: -1.5,
    f1MembersCount: 4,
    f2MembersCount: 9
  },
  commission: {
    total: 1000,
    currency: 'EUR',
    changePct: 5,
    today: 20,
    avgPerDay: 10,
    chartMax: 2000,
    points: [
      {
        date: '01',
        weekday: 'mon',
        value: '15',
        previousDate: '31',
        previousValue: 10,
        isToday: 1
      },
      { date: '02', weekday: 'tue', previousDate: '01' }
    ]
  },
  topAgents: [{ id: 'a1', name: 'Lan', initials: 'L', r1Rate: 0, lots: '12', keepAmount: 5 }],
  topTraders: [{ id: 't1', name: 'Hung', initials: 'H', tone: 3, lots: 2, isNew: 1 }],
  actions: [
    { id: 'x1', kind: 'unlinked', count: 2, keepPct: 70 },
    { id: 'x2', kind: 'bogus' },
    { id: 'x3', kind: 'clawback', amount: 5, currency: 'USD', ticket: '9', reason: 'scalping' }
  ]
};

function respondWith(body: unknown, status = 200): void {
  globalThis.fetch = mock(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' }
      })
  ) as unknown as typeof fetch;
}

describe('HomeService overview characterization', () => {
  beforeEach(() => respondWith(OVERVIEW_FIXTURE));
  afterEach(() => {
    globalThis.fetch = ORIG_FETCH;
  });

  it('maps F0 commission, wallet, stats, agents and valid actions', async () => {
    const data = await homeService.getOverviewF0();

    expect(data.greeting.name).toBe('Minh Anh');
    expect(data.commission).toEqual({
      total: 1000,
      currency: 'EUR',
      changePct: 5,
      today: 20,
      avgPerDay: 10,
      chartMax: 2000,
      points: [
        {
          date: '01',
          weekday: Weekday.MON,
          value: 15,
          previousDate: '31',
          previousValue: 10,
          isToday: true
        },
        {
          date: '02',
          weekday: Weekday.TUE,
          value: 0,
          previousDate: '01',
          previousValue: 0,
          isToday: false
        }
      ]
    });
    expect(data.wallet.balance).toBe(250.75);
    expect(data.wallet.withdrawnTotal).toBe(40);
    expect(data.stats.volumeLots).toBe(1250.5);
    expect(data.stats.volumeChangePct).toBe(3.2);
    expect(data.stats.paidChangePct).toBe(-1.5);
    expect(data.stats.f1Count).toBe(4);
    expect(data.stats.f2Count).toBe(9);
    expect(data.topAgents).toEqual([
      { id: 'a1', name: 'Lan', initials: 'L', tone: 1, r1Rate: 70, lots: 12, keepAmount: 5 }
    ]);
    expect(data.actions.map((a) => a.id)).toEqual(['x1', 'x3']);
  });

  it('computes the F0 30/40/30 split when the backend sends none', async () => {
    const data = await homeService.getOverviewF0();

    expect(data.split).toEqual({
      total: 1000,
      currency: 'EUR',
      sampleTicket: '88812345',
      you: { amount: 300, pct: 30 },
      f1: { count: 4, amount: 400, pct: 40 },
      f2: { count: 9, amount: 300, pct: 30 }
    });
  });

  it('uses the backend split verbatim when present', async () => {
    const split = {
      total: 10,
      currency: 'USD',
      sampleTicket: 'T1',
      you: { amount: 1, pct: 10 },
      f1: { count: 1, amount: 2, pct: 20 },
      f2: { count: 2, amount: 3, pct: 30 }
    };
    respondWith({ ...OVERVIEW_FIXTURE, split });

    const data = await homeService.getOverviewF0();

    expect(data.split).toEqual(split);
  });

  it('falls back to the empty split when profit is zero', async () => {
    respondWith({ metrics: { actualProfit: 0 } });

    const data = await homeService.getOverviewF0();

    expect(data.split.total).toBe(0);
    expect(data.split.you.pct).toBe(100);
    expect(data.commission.total).toBe(0);
    expect(data.commission.points).toEqual([]);
  });

  it('reads metrics from the top level when no metrics envelope exists', async () => {
    respondWith({ availableBalance: 9, totalWithdrawn: 1 });

    const data = await homeService.getOverviewF0();

    expect(data.wallet.balance).toBe(9);
    expect(data.wallet.withdrawnTotal).toBe(1);
  });

  it('maps F1 traders and derives the branch split from the R2 rate', async () => {
    const data = await homeService.getOverviewF1();

    expect(data.topTraders).toEqual([
      {
        id: 't1',
        name: 'Hung',
        initials: 'H',
        tone: 3,
        lots: 2,
        traderAmount: 0,
        keepAmount: 0,
        isNew: true
      }
    ]);
    expect(data.split).toEqual({
      total: 1666.67,
      currency: 'EUR',
      sampleTicket: '88812345',
      r2Rate: 40,
      you: { amount: 1000, pct: 60 },
      traders: { count: 9, amount: 666.67, pct: 40 }
    });
    expect(data.stats.traders).toBe(9);
    expect(data.stats.volumeLots).toBe(1250.5);
  });

  it('maps F2 rebate with received equal to total and zero clawback', async () => {
    const data = await homeService.getOverviewF2();

    expect(data.rebate.received).toBe(1000);
    expect(data.rebate.clawedBack).toBe(0);
    expect(data.rebate.currency).toBe('EUR');
    expect(data.wallet.balance).toBe(250.75);
    expect(data.stats.volumeLots).toBe(1250.5);
    expect(data.greeting.name).toBe('Minh Anh');
  });

  it('maps unlinked F2 balances from snake_case fields', async () => {
    respondWith({ available_balance: '12.5', total_withdrawn: 3 });

    const data = await homeService.getOverviewF2Unlinked();

    expect(data.available).toBe(12.5);
    expect(data.withdrawnTotal).toBe(3);
    expect(data.volumeLots).toBe(0);
  });

  it('returns the empty overview on HTTP failure', async () => {
    respondWith({ message: 'boom' }, 500);

    const f0 = await homeService.getOverviewF0();
    const f1 = await homeService.getOverviewF1();
    const f2 = await homeService.getOverviewF2();
    const unlinked = await homeService.getOverviewF2Unlinked();

    expect(f0.wallet.balance).toBe(0);
    expect(f0.greeting.name).toBe('Master IB');
    expect(f1.greeting.name).toBe('Sub IB');
    expect(f2.greeting.name).toBe('Trader');
    expect(unlinked.available).toBe(0);
  });

  it('returns the empty overview for a non-object payload', async () => {
    respondWith(null);

    const data = await homeService.getOverviewF0();

    expect(data.wallet.balance).toBe(0);
    expect(data.topAgents).toEqual([]);
  });
});
