import type { OverviewAnalyticsResponse, OverviewMetricData } from './types';

export const EMPTY_OVERVIEW_METRICS: OverviewMetricData = {
  totalVolume: 0,
  totalVolumeChangePercent: 0,
  actualProfit: 0,
  actualProfitChangePercent: 0,
  accumulatedCommissionF0: 0,
  f1MembersCount: 0,
  f2MembersCount: 0
};

export function emptyOverviewAnalytics(): OverviewAnalyticsResponse {
  return { metrics: { ...EMPTY_OVERVIEW_METRICS }, profitByExchange: [], volumeByExchange: [] };
}

/** The /overview endpoint always reports an available balance (0 when absent). */
export function withAvailableBalance(
  response: OverviewAnalyticsResponse
): OverviewAnalyticsResponse {
  return {
    ...response,
    metrics: { ...response.metrics, availableBalance: response.metrics.availableBalance ?? 0 }
  };
}
