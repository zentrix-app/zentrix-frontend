import { useQuery } from '@tanstack/react-query';
import { brokerService } from './service';
import type {
  BrokersResponse,
  MetricsResponse,
  Period,
  TreeResponse,
  TransactionsResponse
} from './types';

export const exchangeKeys = {
  all: ['brokers'] as const,
  list: () => [...exchangeKeys.all, 'list'] as const,
  metrics: (brokerSlug: string | null, nodeId?: string, period: Period = 'day') =>
    [...exchangeKeys.all, 'metrics', brokerSlug ?? 'all', nodeId ?? 'root', period] as const,
  tree: (brokerSlug: string | null) => [...exchangeKeys.all, 'tree', brokerSlug ?? 'all'] as const,
  transactions: (
    brokerSlug: string | null,
    nodeId?: string,
    period: Period = 'day',
    search: string = ''
  ) =>
    [
      ...exchangeKeys.all,
      'transactions',
      brokerSlug ?? 'all',
      nodeId ?? 'root',
      period,
      search
    ] as const
};

export function useBrokers() {
  return useQuery<BrokersResponse>({
    queryKey: exchangeKeys.list(),
    queryFn: () => brokerService.getBrokers()
  });
}

export function useBrokerMetrics(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = 'day',
  enabled: boolean = true
) {
  return useQuery<MetricsResponse>({
    queryKey: exchangeKeys.metrics(brokerSlug, nodeId, period),
    queryFn: () => brokerService.getMetrics(brokerSlug, nodeId, period),
    enabled: !!brokerSlug && enabled
  });
}

export function useBrokerTree(brokerSlug: string | null, enabled: boolean = true) {
  return useQuery<TreeResponse>({
    queryKey: exchangeKeys.tree(brokerSlug),
    queryFn: () => brokerService.getTree(brokerSlug),
    enabled: !!brokerSlug && enabled
  });
}

export function useBrokerTransactions(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = 'day',
  search: string = '',
  enabled: boolean = true
) {
  return useQuery<TransactionsResponse>({
    queryKey: exchangeKeys.transactions(brokerSlug, nodeId, period, search),
    queryFn: () => brokerService.getTransactions(brokerSlug, nodeId, period, search),
    enabled: !!brokerSlug && enabled
  });
}
