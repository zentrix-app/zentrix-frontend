// ============================================================
// ZENTRIX CRM - Exchange Manager Service Layer
// ============================================================

import { typedApiClient } from '@/lib/api-client';
import type {
  ExchangesResponse,
  TreeResponse,
  MetricsResponse,
  TransactionsResponse
} from './types';

export async function getExchanges(): Promise<ExchangesResponse> {
  return typedApiClient<ExchangesResponse>('/exchanges');
}

export async function getTreeData(exchangeId: string, tier: string): Promise<TreeResponse> {
  return typedApiClient<TreeResponse>(`/exchanges/${exchangeId}/tree?tier=${tier}`);
}

export async function getMetrics(
  exchangeId: string,
  period: string,
  nodeId?: string
): Promise<MetricsResponse> {
  const params = new URLSearchParams({ period });
  if (nodeId) params.set('nodeId', nodeId);
  return typedApiClient<MetricsResponse>(`/exchanges/${exchangeId}/metrics?${params}`);
}

export async function getTransactions(
  exchangeId: string,
  period: string,
  nodeId?: string
): Promise<TransactionsResponse> {
  const params = new URLSearchParams({ period });
  if (nodeId) params.set('nodeId', nodeId);
  return typedApiClient<TransactionsResponse>(`/exchanges/${exchangeId}/transactions?${params}`);
}
