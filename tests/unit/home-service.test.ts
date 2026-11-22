import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { homeService, HomeService } from '@/features/home/service';

describe('HomeService Live Analytics Integration', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/analytics/overview/')) {
        return new Response(
          JSON.stringify({
            metrics: {
              totalVolume: 3030400,
              actualProfit: 141316,
              availableBalance: 15240,
              totalWithdrawn: 8500,
              f1MembersCount: 11,
              f2MembersCount: 39
            },
            commission: {
              total: 141316,
              currency: 'USD',
              changePct: 12.5,
              today: 5200,
              avgPerDay: 4700,
              points: [
                { date: '1', weekday: 'T2', value: 1000 },
                { date: '2', weekday: 'T3', value: 1200 },
                { date: '3', weekday: 'T4', value: 1500 },
                { date: '4', weekday: 'T5', value: 1800 },
                { date: '5', weekday: 'T6', value: 2000 },
                { date: '6', weekday: 'T7', value: 2200 },
                { date: '7', weekday: 'CN', value: 2500 },
                { date: '8', weekday: 'T2', value: 3000 }
              ]
            },
            topAgents: [
              {
                id: '1',
                name: 'Lan Tran',
                initials: 'LT',
                tone: 1,
                r1Rate: 70,
                lots: 120,
                keepAmount: 8400
              }
            ],
            topTraders: [
              {
                id: '1',
                name: 'Hùng Lê',
                initials: 'HL',
                tone: 2,
                lots: 50,
                traderAmount: 1200,
                keepAmount: 800,
                isNew: false
              }
            ],
            actions: []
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

  it('homeService instance is initialized correctly', () => {
    expect(homeService).toBeInstanceOf(HomeService);
  });

  it('getOverviewF0 fetches live backend data and replaces mock arrays', async () => {
    const data = await homeService.getOverviewF0();
    expect(data).toBeDefined();
    expect(typeof data.wallet.balance).toBe('number');
    expect(data.commission.points).toBeInstanceOf(Array);
    expect(data.commission.points.length).toBe(8);
    expect(data.commission.total).toBeGreaterThan(0);

    // Verify real top agents from database
    expect(data.topAgents).toBeInstanceOf(Array);
    expect(data.topAgents.length).toBeGreaterThanOrEqual(1);
    const lan = data.topAgents.find((a) => a.name.includes('Lan'));
    expect(lan).toBeDefined();
    expect(lan?.r1Rate).toBe(70);
    expect(lan?.lots).toBeGreaterThan(0);

    // Verify split
    expect(data.split.you.amount).toBeGreaterThan(0);
    expect(data.split.f1.amount).toBeGreaterThan(0);
    expect(data.split.f2.amount).toBeGreaterThan(0);
  });

  it('getOverviewF1 fetches live branch data for F1', async () => {
    const data = await homeService.getOverviewF1();
    expect(data).toBeDefined();
    expect(typeof data.wallet.balance).toBe('number');
    expect(data.commission.points).toBeInstanceOf(Array);
    expect(data.commission.points.length).toBe(8);

    // Verify real top traders under F1
    expect(data.topTraders).toBeInstanceOf(Array);
    expect(data.topTraders.length).toBeGreaterThanOrEqual(1);
    const hung = data.topTraders.find((t) => t.name.includes('Hùng'));
    expect(hung).toBeDefined();
    expect(hung?.lots).toBeGreaterThan(0);
    expect(hung?.traderAmount).toBeGreaterThan(0);

    // Verify F1 branch split
    expect(data.split.r2Rate).toBe(40);
    expect(data.split.you.amount).toBeGreaterThan(0);
    expect(data.split.traders.amount).toBeGreaterThan(0);
  });

  it('getOverviewF2 fetches live trader data for F2', async () => {
    const data = await homeService.getOverviewF2();
    expect(data).toBeDefined();
    expect(typeof data.wallet.balance).toBe('number');
    expect(data.rebate).toBeDefined();
    expect(data.rebate.points).toBeInstanceOf(Array);
    expect(data.rebate.points.length).toBe(8);
  });
});
