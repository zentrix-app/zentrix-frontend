/**
 * ----------------------------------------------------------------------------
 * ISOLATED MOCK FALLBACK ADAPTER FOR BROKER / EXCHANGE SERVICE
 * ----------------------------------------------------------------------------
 * This module provides development and offline fallbacks when zentrix-backend-go
 * is unreachable. It is kept completely separate so it can be cleanly detached.
 */

import {
  CHART_DATA,
  EXCHANGES_CARDS,
  F0_TREE,
  NODE_STATS,
  TRANSACTIONS,
  type Period
} from '@/features/exchange-manager/constants';
import type {
  BrokerSummary,
  BrokersResponse,
  MetricsResponse,
  TransactionsResponse,
  TreeResponse
} from '@/lib/services/broker.service';

export const brokerFallbackAdapter = {
  getBrokers(): BrokersResponse {
    const mockBrokers: BrokerSummary[] = [
      {
        brokerId: 'b-01',
        name: 'Exness',
        slug: 'exness',
        webhookUrl: null,
        refApiUrl: null,
        isActive: true,
        wallets: []
      },
      {
        brokerId: 'b-02',
        name: 'HFM',
        slug: 'hfm',
        webhookUrl: null,
        refApiUrl: null,
        isActive: true,
        wallets: []
      },
      {
        brokerId: 'b-03',
        name: 'Vantage',
        slug: 'vantage',
        webhookUrl: null,
        refApiUrl: null,
        isActive: false,
        wallets: []
      }
    ];
    return { brokers: mockBrokers, exchangesCards: EXCHANGES_CARDS };
  },

  getTree(parentId?: string): TreeResponse {
    if (parentId) {
      const subNodes = F0_TREE.nodes.filter((n) => n.parentId === parentId);
      const subEdges = F0_TREE.edges.filter((e) => e.source === parentId);
      return { nodes: subNodes, edges: subEdges } as unknown as TreeResponse;
    }
    return F0_TREE as unknown as TreeResponse;
  },

  getMetrics(nodeId: string | undefined, period: Period): MetricsResponse {
    const targetNode = nodeId || 'F0';
    const stats = NODE_STATS[targetNode] || NODE_STATS['F0'];
    const chart = CHART_DATA[period] || CHART_DATA['day'];
    return { stats, chart };
  },

  getTransactions(
    nodeId: string | undefined,
    period: Period,
    search?: string
  ): TransactionsResponse {
    let filtered = TRANSACTIONS;
    if (nodeId) {
      filtered = filtered.filter((t) => t.userId === nodeId);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (t) => t.id.toLowerCase().includes(q) || t.userLabel.toLowerCase().includes(q)
      );
    }
    const chart = CHART_DATA[period] || CHART_DATA['day'];
    return { transactions: filtered, chart };
  }
};
