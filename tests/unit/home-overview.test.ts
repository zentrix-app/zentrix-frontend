import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { Weekday } from '@/features/home/enums';
import { homeService } from '@/features/home/service';

const ORIG_FETCH = globalThis.fetch;
const TENANT = '00000000-0000-0000-0000-000000005101';
const USER = '2b7c1e4a-1111-4222-8333-444455556666';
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
    const data = await homeService.getOverviewF0(TENANT, USER);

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
      { id: 'a1', name: 'Lan', initials: 'L', tone: 1, r1Rate: 0, lots: 12, keepAmount: 5 }
    ]);
    expect(data.actions.map((a) => a.id)).toEqual(['x1', 'x3']);
  });

  it('never invents an F0 split when the backend sends none', async () => {
    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(data.split).toEqual({
      total: 0,
      currency: 'USD',
      sampleTicket: '',
      you: { amount: 0, pct: 0 },
      f1: { count: 0, amount: 0, pct: 0 },
      f2: { count: 0, amount: 0, pct: 0 }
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

    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(data.split).toEqual(split);
  });

  it('falls back to the empty split when profit is zero', async () => {
    respondWith({ metrics: { actualProfit: 0 } });

    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(data.split.total).toBe(0);
    expect(data.split.you.pct).toBe(0);
    expect(data.commission.total).toBe(0);
    expect(data.commission.points).toEqual([]);
  });

  it('reads metrics from the top level when no metrics envelope exists', async () => {
    respondWith({ availableBalance: 9, totalWithdrawn: 1 });

    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(data.wallet.balance).toBe(9);
    expect(data.wallet.withdrawnTotal).toBe(1);
  });

  it('maps F1 traders and leaves R2 empty without a backend split', async () => {
    const data = await homeService.getOverviewF1(TENANT, USER);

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
      total: 0,
      currency: 'USD',
      sampleTicket: '',
      r2Rate: null,
      you: { amount: 0, pct: 0 },
      traders: { count: 0, amount: 0, pct: 0 }
    });
    expect(data.stats.traders).toBe(9);
    expect(data.stats.volumeLots).toBe(1250.5);
  });

  it('maps F2 rebate without inventing received/clawback totals', async () => {
    const data = await homeService.getOverviewF2(TENANT, USER);

    expect(data.rebate.total).toBe(1000);
    expect(data.rebate.received).toBeUndefined();
    expect(data.rebate.clawedBack).toBeUndefined();
    expect(data.rebate.currency).toBe('EUR');
    expect(data.wallet.balance).toBe(250.75);
    expect(data.stats.volumeLots).toBe(1250.5);
    expect(data.greeting.name).toBe('Minh Anh');
  });

  it('maps unlinked F2 balances from snake_case fields', async () => {
    respondWith({ available_balance: '12.5', total_withdrawn: 3 });

    const data = await homeService.getOverviewF2Unlinked(TENANT, USER);

    expect(data.available).toBe(12.5);
    expect(data.withdrawnTotal).toBe(3);
    expect(data.volumeLots).toBe(0);
  });

  it('propagates HTTP failures so the view shows an error state', async () => {
    respondWith({ message: 'boom' }, 500);

    await expect(homeService.getOverviewF0(TENANT, USER)).rejects.toThrow();
    await expect(homeService.getOverviewF1(TENANT, USER)).rejects.toThrow();
    await expect(homeService.getOverviewF2(TENANT, USER)).rejects.toThrow();
    await expect(homeService.getOverviewF2Unlinked(TENANT, USER)).rejects.toThrow();
  });

  it('fails on a null gateway payload instead of showing zeros', async () => {
    respondWith({ success: true, data: null });

    await expect(homeService.getOverviewF0(TENANT, USER)).rejects.toThrow('Empty');
    await expect(homeService.getOverviewF2Unlinked(TENANT, USER)).rejects.toThrow('Empty');
  });

  it('gives no change when the previous period had no commission', async () => {
    const points = [
      { date: '01', weekday: 'mon', value: 15, previousDate: '31', previousValue: 0 }
    ];
    respondWith({
      ...OVERVIEW_FIXTURE,
      commission: { ...OVERVIEW_FIXTURE.commission, changePct: 100, points }
    });

    const data = await homeService.getOverviewF0(TENANT, USER);

    expect(data.commission.changePct).toBeNull();
    expect(data.commission.total).toBe(1000);
  });

  it('keeps omitted overview fields unknown instead of filling them', async () => {
    respondWith({
      metrics: { totalVolume: '3' },
      commission: { total: '1', points: [{ value: 1, previousValue: 1 }] },
      topAgents: [{ id: 'a1', name: 'Lan' }],
      split: { total: '5', you: { amount: '5', pct: '100' } },
      actions: [{ id: 'invite', kind: 'invite', code: 'C' }]
    });
    const f0 = await homeService.getOverviewF0(TENANT, USER);
    expect(f0.stats.volumeChangePct).toBeNull();
    expect(f0.commission.changePct).toBeNull();
    expect(f0.topAgents[0].r1Rate).toBeNull();
    expect(f0.split.sampleTicket).toBe('');
    const f1 = await homeService.getOverviewF1(TENANT, USER);
    expect(f1.split.r2Rate).toBeNull();
    expect(f1.stats.linkedThisMonth).toBeNull();
  });

  it('keeps a real zero of new links', async () => {
    respondWith({ actions: [{ id: 'i', kind: 'invite', code: 'C', linkedThisMonth: 0 }] });
    expect((await homeService.getOverviewF1(TENANT, USER)).stats.linkedThisMonth).toBe(0);
  });

  it('offers no sample trade when nothing was split', async () => {
    const part = { amount: 0, pct: 0, count: 0 };
    const split = { total: 0, currency: 'USD', sampleTicket: '88812345', you: part, traders: part };
    respondWith({ ...OVERVIEW_FIXTURE, split });

    expect((await homeService.getOverviewF0(TENANT, USER)).split.sampleTicket).toBe('');
    expect((await homeService.getOverviewF1(TENANT, USER)).split.sampleTicket).toBe('');
  });
});
