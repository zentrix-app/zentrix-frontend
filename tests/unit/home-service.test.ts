import { describe, expect, it } from 'bun:test';
import { homeService, HomeService } from '@/features/home/service';

describe('HomeService Live Analytics Integration', () => {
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
