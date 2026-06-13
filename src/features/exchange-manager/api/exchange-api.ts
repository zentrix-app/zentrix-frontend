// ============================================================
// ZENTRIX CRM - Exchange Manager API
// queryOptions + fetch functions mapped to real backend endpoints
// ============================================================

import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Period } from '@/constants/exchange-manager';
import { EXCHANGES_CARDS } from '@/constants/exchange-manager';
import type { TreeNode as UserTreeNode, TreeEdge as UserTreeEdge } from '@/types/api/users';
import type {
  BrokersResponse,
  BrokerSummary,
  TreeResponse,
  MetricsResponse,
  TransactionsResponse
} from './types';

// ---------- Query Key Factory ----------

export const brokerKeys = {
  all: ['brokers'] as const,
  list: () => [...brokerKeys.all, 'list'] as const,
  tree: (brokerSlug: string | null) => [...brokerKeys.all, 'tree', brokerSlug] as const,
  metrics: (brokerSlug: string | null, nodeId: string | undefined, period: Period) =>
    [...brokerKeys.all, 'metrics', brokerSlug, nodeId, period] as const,
  transactions: (brokerSlug: string | null, nodeId: string | undefined, period: Period) =>
    [...brokerKeys.all, 'transactions', brokerSlug, nodeId, period] as const
};

// ---------- Query Options ----------

/**
 * GET /brokers — list all active brokers (replaces /exchanges)
 */
export function brokersQueryOptions() {
  return queryOptions<BrokersResponse, Error>({
    queryKey: brokerKeys.list(),
    queryFn: () =>
      apiClient<BrokerSummary[]>('/brokers').then((brokers) => {
        const exchangesCards = EXCHANGES_CARDS.map((card) => {
          const matched = brokers.find((b) => b.slug.toLowerCase() === card.id.toLowerCase());
          return {
            ...card,
            status: matched
              ? matched.isActive
                ? ('active' as const)
                : ('none' as const)
              : ('none' as const)
          };
        });
        return { brokers, exchangesCards };
      })
  });
}

/**
 * GET /users/tree?brokerSlug=<slug> — referral tree for current user
 * Replaces /exchanges/:id/tree
 */
export function treeQueryOptions(brokerSlug: string | null) {
  return queryOptions<TreeResponse, Error>({
    queryKey: brokerKeys.tree(brokerSlug),
    queryFn: async () => {
      const params = brokerSlug ? `?brokerSlug=${brokerSlug}` : '';
      const raw = await apiClient<{ nodes: UserTreeNode[]; edges: UserTreeEdge[] }>(
        `/users/tree${params}`
      );

      const nodes = raw.nodes.map((n) => {
        const edge = raw.edges.find((e) => e.target === n.id);
        const parentId = edge ? edge.source : undefined;
        const tierLabel = n.tier.toUpperCase() as TreeResponse['nodes'][number]['tierLabel'];

        return {
          ...n,
          tierLabel,
          type: tierLabel,
          label: n.email,
          volume: 0, // Fallback volume
          parentId
        };
      });

      const edges = raw.edges.map((e) => ({
        ...e,
        id: `edge-${e.source}-${e.target}`
      }));

      return { nodes, edges };
    },
    enabled: !!brokerSlug
  });
}

/**
 * GET /users/metrics?brokerSlug=&nodeId=&period=
 * Replaces /exchanges/:id/metrics
 *
 * Note: Backend does not yet have this endpoint — returns mock-compatible shape.
 * Will be wired once GET /users/metrics is added to backend.
 */
export function metricsQueryOptions(
  brokerSlug: string | null,
  nodeId: string | undefined,
  period: Period
) {
  return queryOptions<MetricsResponse, Error>({
    queryKey: brokerKeys.metrics(brokerSlug, nodeId, period),
    queryFn: () => {
      const params = new URLSearchParams({ period });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      return apiClient<MetricsResponse>(`/users/metrics?${params}`);
    },
    enabled: !!brokerSlug
  });
}

/**
 * GET /rebates — paginated rebate events, filtered by broker + node
 * Replaces /exchanges/:id/transactions
 */
export function transactionsQueryOptions(
  brokerSlug: string | null,
  nodeId: string | undefined,
  period: Period
) {
  return queryOptions<TransactionsResponse, Error>({
    queryKey: brokerKeys.transactions(brokerSlug, nodeId, period),
    queryFn: () => {
      const params = new URLSearchParams({ period });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      return apiClient<TransactionsResponse>(`/rebates?${params}`);
    },
    enabled: !!brokerSlug
  });
}

// ---------- Backward-compat aliases (to avoid breaking the hook layer) ----------

/** @deprecated Use brokersQueryOptions */
export const exchangesQueryOptions = brokersQueryOptions;
