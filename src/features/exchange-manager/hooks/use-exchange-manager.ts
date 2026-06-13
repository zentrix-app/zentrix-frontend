// ============================================================
// ZENTRIX CRM - Exchange Manager React Query Hooks
// ============================================================

import type { Tier, Period } from '@/constants/exchange-manager';
import type { UseQueryResult } from '@tanstack/react-query';
import type {
  ExchangesResponse,
  TreeResponse,
  MetricsResponse,
  TransactionsResponse
} from '../api/types';
import {
  exchangesQueryOptions,
  treeQueryOptions,
  metricsQueryOptions,
  transactionsQueryOptions
} from '../api/exchange-api';
import { useQuery } from '@tanstack/react-query';

export type { Tier, Period };

export type { TreeNode, TreeEdge, TreeResponse } from '../api/types';
export type { StatsData, ChartDataPoint, MetricsResponse } from '../api/types';
export type { Transaction, TransactionsResponse } from '../api/types';
export type { ExchangeSummary } from '../api/types';

// ---------- Hooks ----------

/**
 * List all exchanges available to the user
 */
export function useExchanges(): UseQueryResult<ExchangesResponse, Error> {
  return useQuery(exchangesQueryOptions());
}

/**
 * Get tree structure for an exchange (F0/F1 see different trees)
 */
export function useTreeData(
  exchangeId: string | null,
  tier: Tier
): UseQueryResult<TreeResponse, Error> {
  return useQuery(treeQueryOptions(exchangeId, tier));
}

/**
 * Get metrics (stats + chart) for the selected node
 */
export function useMetrics(
  exchangeId: string | null,
  nodeId?: string,
  period: Period = 'day'
): UseQueryResult<MetricsResponse, Error> {
  return useQuery(metricsQueryOptions(exchangeId, nodeId, period));
}

/**
 * Get transactions list + chart data
 */
export function useTransactions(
  exchangeId: string | null,
  nodeId?: string,
  period: Period = 'day'
): UseQueryResult<TransactionsResponse, Error> {
  return useQuery(transactionsQueryOptions(exchangeId, nodeId, period));
}
