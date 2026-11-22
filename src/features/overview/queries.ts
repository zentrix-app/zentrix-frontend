import { useQuery } from '@tanstack/react-query';
import { analyticsService } from './service';
import type {
  ExchangeProfitItem,
  ExchangeVolumeItem,
  OverviewAnalyticsResponse,
  OverviewMetricData
} from './types';

export const analyticsKeys = {
  all: ['analytics'] as const,
  overview: () => [...analyticsKeys.all, 'overview'] as const,
  metrics: () => [...analyticsKeys.all, 'metrics'] as const,
  profitByExchange: () => [...analyticsKeys.all, 'profit-by-exchange'] as const,
  volumeByExchange: () => [...analyticsKeys.all, 'volume-by-exchange'] as const
};

export function useOverviewAnalytics() {
  return useQuery<OverviewAnalyticsResponse>({
    queryKey: analyticsKeys.overview(),
    queryFn: ({ signal }) => analyticsService.getOverviewAnalytics({ signal })
  });
}

export function useOverviewMetrics() {
  return useQuery<OverviewMetricData>({
    queryKey: analyticsKeys.metrics(),
    queryFn: ({ signal }) => analyticsService.getOverviewMetrics({ signal })
  });
}

export function useExchangeProfitStats() {
  return useQuery<ExchangeProfitItem[]>({
    queryKey: analyticsKeys.profitByExchange(),
    queryFn: ({ signal }) => analyticsService.getProfitByExchange({ signal })
  });
}

export function useExchangeVolumeStats() {
  return useQuery<ExchangeVolumeItem[]>({
    queryKey: analyticsKeys.volumeByExchange(),
    queryFn: ({ signal }) => analyticsService.getVolumeByExchange({ signal })
  });
}
