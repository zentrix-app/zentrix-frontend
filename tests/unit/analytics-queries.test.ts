import { describe, expect, it } from 'bun:test';
import {
  analyticsKeys,
  useOverviewAnalytics,
  useOverviewMetrics,
  useExchangeProfitStats,
  useExchangeVolumeStats
} from '@/features/overview/api/queries';

describe('Analytics React Query Keys and Hooks', () => {
  it('generates consistent analytics query keys', () => {
    expect(analyticsKeys.all).toEqual(['analytics']);
    expect(analyticsKeys.overview()).toEqual(['analytics', 'overview']);
    expect(analyticsKeys.metrics()).toEqual(['analytics', 'metrics']);
    expect(analyticsKeys.profitByExchange()).toEqual(['analytics', 'profit-by-exchange']);
    expect(analyticsKeys.volumeByExchange()).toEqual(['analytics', 'volume-by-exchange']);
  });

  it('exports all standard analytics hooks as functions', () => {
    expect(typeof useOverviewAnalytics).toBe('function');
    expect(typeof useOverviewMetrics).toBe('function');
    expect(typeof useExchangeProfitStats).toBe('function');
    expect(typeof useExchangeVolumeStats).toBe('function');
  });
});
