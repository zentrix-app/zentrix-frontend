// ============================================================
// ZENTRIX CRM - Exchange Manager API
// queryOptions + fetch functions co-located per endpoint
// ============================================================

import { queryOptions } from '@tanstack/react-query';
import { typedApiClient } from '@/lib/api-client';
import type { Tier, Period } from '@/constants/exchange-manager';
import type {
  ExchangesResponse,
  TreeResponse,
  MetricsResponse,
  TransactionsResponse
} from './types';

// ---------- Query Key Factory ----------

export const exchangeKeys = {
  all: ['exchanges'] as const,
  exchanges: () => [...exchangeKeys.all, 'list'] as const,
  tree: (exchangeId: string | null, tier: Tier) =>
    [...exchangeKeys.all, 'tree', exchangeId, tier] as const,
  metrics: (exchangeId: string | null, nodeId: string | undefined, period: Period) =>
    [...exchangeKeys.all, 'metrics', exchangeId, nodeId, period] as const,
  transactions: (exchangeId: string | null, nodeId: string | undefined, period: Period) =>
    [...exchangeKeys.all, 'transactions', exchangeId, nodeId, period] as const
};

// ---------- Query Options ----------

export function exchangesQueryOptions() {
  return queryOptions<ExchangesResponse, Error>({
    queryKey: exchangeKeys.exchanges(),
    queryFn: () => typedApiClient<ExchangesResponse>('/exchanges')
  });
}

export function treeQueryOptions(exchangeId: string | null, tier: Tier) {
  return queryOptions<TreeResponse, Error>({
    queryKey: exchangeKeys.tree(exchangeId, tier),
    queryFn: () => typedApiClient<TreeResponse>(`/exchanges/${exchangeId}/tree?tier=${tier}`),
    enabled: !!exchangeId
  });
}

export function metricsQueryOptions(
  exchangeId: string | null,
  nodeId: string | undefined,
  period: Period
) {
  return queryOptions<MetricsResponse, Error>({
    queryKey: exchangeKeys.metrics(exchangeId, nodeId, period),
    queryFn: () => {
      const params = new URLSearchParams({ period });
      if (nodeId) params.set('nodeId', nodeId);
      return typedApiClient<MetricsResponse>(`/exchanges/${exchangeId}/metrics?${params}`);
    },
    enabled: !!exchangeId
  });
}

export function transactionsQueryOptions(
  exchangeId: string | null,
  nodeId: string | undefined,
  period: Period
) {
  return queryOptions<TransactionsResponse, Error>({
    queryKey: exchangeKeys.transactions(exchangeId, nodeId, period),
    queryFn: () => {
      const params = new URLSearchParams({ period });
      if (nodeId) params.set('nodeId', nodeId);
      return typedApiClient<TransactionsResponse>(
        `/exchanges/${exchangeId}/transactions?${params}`
      );
    },
    enabled: !!exchangeId
  });
}
