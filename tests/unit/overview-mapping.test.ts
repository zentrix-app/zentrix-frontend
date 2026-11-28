import { afterEach, describe, expect, it, mock } from 'bun:test';
import { analyticsService } from '@/features/overview/service';

const EMPTY_METRICS = {
  totalVolume: 0,
  totalVolumeChangePercent: 0,
  actualProfit: 0,
  actualProfitChangePercent: 0,
  accumulatedCommissionF0: 0,
  f1MembersCount: 0,
  f2MembersCount: 0
};

function respondWith(body: unknown, status = 200) {
  globalThis.fetch = mock(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' }
      })
  ) as unknown as typeof fetch;
}

describe('overview analytics mapping (characterization)', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('coerces string metrics to numbers and keeps chart arrays', async () => {
    respondWith({
      metrics: {
        totalVolume: '3030400',
        totalVolumeChangePercent: 12.5,
        actualProfit: '141316',
        actualProfitChangePercent: null,
        accumulatedCommissionF0: 250000,
        f1MembersCount: '11',
        f2MembersCount: 39,
        availableBalance: '15240'
      },
      profitByExchange: [{ name: 'Binance', profit: 55400, percentage: 39.2 }],
      volumeByExchange: [{ exchange: 'binance', volume: 1200000, percent: 40 }]
    });
    const data = await analyticsService.getOverviewAnalytics();
    expect(data.metrics).toEqual({
      totalVolume: 3030400,
      totalVolumeChangePercent: 12.5,
      actualProfit: 141316,
      actualProfitChangePercent: 0,
      accumulatedCommissionF0: 250000,
      f1MembersCount: 11,
      f2MembersCount: 39,
      availableBalance: 15240
    });
    expect(data.profitByExchange).toEqual([{ name: 'Binance', profit: 55400, percentage: 39.2 }]);
    expect(data.volumeByExchange).toEqual([{ exchange: 'binance', volume: 1200000, percent: 40 }]);
  });

  it('fills missing numeric metric fields with 0', async () => {
    respondWith({ metrics: { totalVolume: 10 }, profitByExchange: [], volumeByExchange: [] });
    const data = await analyticsService.getOverviewAnalytics();
    expect(data.metrics.totalVolume).toBe(10);
    expect(data.metrics.f1MembersCount).toBe(0);
    expect(data.metrics.availableBalance).toBe(0);
  });

  it('returns the empty report when the request fails', async () => {
    respondWith({ message: 'boom' }, 500);
    expect(await analyticsService.getOverviewAnalytics()).toEqual({
      metrics: EMPTY_METRICS,
      profitByExchange: [],
      volumeByExchange: []
    });
  });

  it('returns empty metrics, profit and volume on failure', async () => {
    respondWith({ message: 'boom' }, 500);
    expect(await analyticsService.getOverviewMetrics()).toEqual(EMPTY_METRICS);
    expect(await analyticsService.getProfitByExchange()).toEqual([]);
    expect(await analyticsService.getVolumeByExchange()).toEqual([]);
  });
});
