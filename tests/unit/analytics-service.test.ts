import { describe, expect, it } from 'bun:test';
import { analyticsService, AnalyticsService } from '@/features/overview/api/service';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { GET as analyticsGet } from '@/app/api/analytics/[...path]/route';

describe('AnalyticsService & BFF Gateway', () => {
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
