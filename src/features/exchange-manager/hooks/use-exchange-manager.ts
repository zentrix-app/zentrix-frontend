// ============================================================
// ZENTRIX CRM - Exchange Manager React Query Hooks
// Updated to use real backend broker/user/rebate endpoints
// ============================================================

import type { Tier, Period } from '@/constants/exchange-manager';
import type { UseQueryResult } from '@tanstack/react-query';
import type {
  BrokersResponse,
  TreeResponse,
  MetricsResponse,
  TransactionsResponse
} from '../api/types';
import {
  brokersQueryOptions,
  treeQueryOptions,
  metricsQueryOptions,
  transactionsQueryOptions
} from '../api/exchange-api';
import { useQuery } from '@tanstack/react-query';

export type { Tier, Period };

// Re-export types for consumers
export type { TreeNode, TreeEdge, TreeResponse } from '../api/types';
export type { StatsData, ChartDataPoint, MetricsResponse } from '../api/types';
export type { Transaction, TransactionsResponse } from '../api/types';
export type { BrokerSummary } from '../api/types';

// ---------- Hooks ----------

/**
 * List all active brokers available to the user.
 * Maps to: GET /api/v1/brokers
 */
export function useBrokers(): UseQueryResult<BrokersResponse, Error> {
  return useQuery(brokersQueryOptions());
}

/**
 * Get referral tree structure for a broker (F0 sees full tree, F1 sees sub-tree).
 * Maps to: GET /api/v1/users/tree?brokerSlug=<slug>
 */
export function useTreeData(
  brokerSlug: string | null,
  _tier?: string
): UseQueryResult<TreeResponse, Error> {
  return useQuery(treeQueryOptions(brokerSlug));
}

/**
 * Get metrics (stats + chart) for a specific node or the whole tree.
 * Maps to: GET /api/v1/users/metrics?brokerSlug=&nodeId=&period=
 */
export function useMetrics(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = 'day'
): UseQueryResult<MetricsResponse, Error> {
  return useQuery(metricsQueryOptions(brokerSlug, nodeId, period));
}

/**
 * Get rebate transactions list + chart data.
 * Maps to: GET /api/v1/rebates?brokerSlug=&nodeId=&period=
 */
export function useTransactions(
  brokerSlug: string | null,
  nodeId?: string,
  period: Period = 'day'
): UseQueryResult<TransactionsResponse, Error> {
  return useQuery(transactionsQueryOptions(brokerSlug, nodeId, period));
}

// ---------- Backward-compat aliases ----------

/** @deprecated Use useBrokers */
export const useExchanges = useBrokers;
