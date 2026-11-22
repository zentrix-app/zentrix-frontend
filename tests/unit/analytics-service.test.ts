import { describe, expect, it, mock, beforeEach, afterEach } from 'bun:test';
import { analyticsService, AnalyticsService } from '@/features/overview/service';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as analyticsGet } from '@/app/api/analytics/[...path]/route';

describe('AnalyticsService & BFF Gateway', () => {
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes('/overview')) {
        return new Response(
          JSON.stringify({
            metrics: {
              totalVolume: 3030400,
              totalVolumeChangePercent: 12.5,
              actualProfit: 141316,
              actualProfitChangePercent: 8.3,
              accumulatedCommissionF0: 250000,
              f1MembersCount: 11,
              f2MembersCount: 39,
              availableBalance: 15240
            },
            profitByExchange: [
              { name: 'Binance', profit: 55400, percentage: 39.2 },
              { name: 'Exness', profit: 42100, percentage: 29.8 },
              { name: 'OKX', profit: 28500, percentage: 20.2 },
              { name: 'Bybit', profit: 15316, percentage: 10.8 }
            ],
            volumeByExchange: [
              { exchange: 'binance', volume: 1200000, percent: 40 },
              { exchange: 'exness', volume: 900000, percent: 30 },
              { exchange: 'okx', volume: 600000, percent: 20 },
              { exchange: 'bybit', volume: 330400, percent: 10 }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/metrics')) {
        return new Response(
          JSON.stringify({
            totalVolume: 3030400,
            totalVolumeChangePercent: 12.5,
            actualProfit: 141316,
            actualProfitChangePercent: 8.3,
            accumulatedCommissionF0: 250000,
            f1MembersCount: 11,
            f2MembersCount: 39
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/exchanges/profit')) {
        return new Response(
          JSON.stringify([
            { name: 'Binance', profit: 55400, percentage: 39.2 },
            { name: 'Exness', profit: 42100, percentage: 29.8 }
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('/exchanges/volume')) {
        return new Response(
          JSON.stringify([
            { exchange: 'binance', volume: 1200000, percent: 40 },
            { exchange: 'exness', volume: 900000, percent: 30 }
          ]),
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

  it('correctly configures ANALYTICS service gateway constant', () => {
    expect(SERVICE_CONFIGS.ANALYTICS).toBeDefined();
    expect(SERVICE_CONFIGS.ANALYTICS.name).toBe('Analytics & Reporting Service');
    expect(SERVICE_CONFIGS.ANALYTICS.prefix).toBe('/api/v1/analytics');
  });

  it('exposes analytics BFF route handlers', () => {
    expect(typeof analyticsGet).toBe('function');
  });

  it('analyticsService instance is correctly initialized with BaseService', () => {
    expect(analyticsService).toBeInstanceOf(AnalyticsService);
  });

  it('getOverviewAnalytics returns full analytics report with metrics and charts', async () => {
    const data = await analyticsService.getOverviewAnalytics();
    expect(data).toBeDefined();
    expect(data.metrics).toBeDefined();
    expect(data.metrics.totalVolume).toBeGreaterThan(0);
    expect(data.profitByExchange).toBeInstanceOf(Array);
    expect(data.volumeByExchange).toBeInstanceOf(Array);
  });

  it('getOverviewMetrics returns metric summary cards data', async () => {
    const metrics = await analyticsService.getOverviewMetrics();
    expect(metrics).toBeDefined();
    expect(metrics.totalVolume).toBe(3030400);
    expect(metrics.actualProfit).toBe(141316);
    expect(metrics.f1MembersCount).toBe(11);
    expect(metrics.f2MembersCount).toBe(39);
  });

  it('getProfitByExchange returns profit stats for exchanges', async () => {
    const profits = await analyticsService.getProfitByExchange();
    expect(profits).toBeInstanceOf(Array);
    expect(profits.length).toBeGreaterThan(0);
    expect(profits[0].name).toBe('Binance');
  });

  it('getVolumeByExchange returns volume stats for exchanges', async () => {
    const volumes = await analyticsService.getVolumeByExchange();
    expect(volumes).toBeInstanceOf(Array);
    expect(volumes.length).toBeGreaterThan(0);
    expect(volumes[0].exchange).toBe('binance');
  });
});
