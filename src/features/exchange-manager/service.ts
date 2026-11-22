import { BaseService } from '@/lib/services/base.service';
import { EXCHANGES_CARDS } from './constants';
import { brokerFallbackAdapter } from './fallback';
import type {
  BrokerSummary,
  BrokersResponse,
  ExchangeCard,
  MetricsResponse,
  Period,
  Tier,
  Transaction,
  TransactionsResponse,
  TreeEdge,
  TreeNode,
  TreeResponse,
  UserTreeEdge,
  UserTreeNode
} from './types';

// Loose shape of a wallet trade row; numbers may arrive as strings
interface RawWalletTrade {
  ticket?: string | number;
  closeTime?: string;
  rebateUsd?: number | string;
  lots?: number | string;
  tradingAccountNumber?: string;
}

export class BrokerService extends BaseService {
  constructor() {
    super('/api/broker');
  }

  /**
   * Fetch all active brokers (with fallback to isolated mock adapter).
   * Matches Go backend: GET /api/v1/brokers
   */
  async getBrokers(): Promise<BrokersResponse> {
    try {
      const brokers = await this.get<BrokerSummary[]>('');
      const exchangesCards = EXCHANGES_CARDS.map((card: ExchangeCard) => {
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
    } catch {
      return brokerFallbackAdapter.getBrokers();
    }
  }

  /**
   * Fetch referral tree structure for a broker (with support for parentId lazy loading).
   * Connects to backend wallet tree endpoint or falls back to isolated adapter.
   */
  async getTree(brokerSlug: string | null, parentId?: string): Promise<TreeResponse> {
    try {
      const res = await fetch(
        '/api/wallet/tree/00000000-0000-0000-0000-000000005101/10000000-0000-0000-0000-000000000001'
      );
      if (res.ok) {
        const body = await res.json();
        const treeData = body?.data;
        if (treeData && treeData.viewer) {
          const nodes: TreeNode[] = [];
          const edges: TreeEdge[] = [];

          // Root viewer node
          nodes.push({
            id: treeData.viewer.id,
            label: treeData.viewer.user_name || treeData.viewer.user_email,
            email: treeData.viewer.user_email,
            type: (treeData.viewer.role as Tier) || 'F0',
            tier: (treeData.viewer.role as Tier) || 'F0',
            tierLabel: (treeData.viewer.role as Tier) || 'F0',
            volume: 0,
            rebateRate: 100,
            walletAddress: null
          });

          // Downline agent and trader nodes
          for (const d of treeData.downlines || []) {
            nodes.push({
              id: d.id,
              label: d.user_name || d.user_email,
              email: d.user_email,
              type: (d.role as Tier) || 'F1',
              tier: (d.role as Tier) || 'F1',
              tierLabel: (d.role as Tier) || 'F1',
              volume: 0,
              parentId: d.parent_tenant_user_id,
              rebateRate: d.role === 'F1' ? 70 : 40,
              walletAddress: null
            });
            if (d.parent_tenant_user_id) {
              edges.push({
                id: `edge-${d.parent_tenant_user_id}-${d.id}`,
                source: d.parent_tenant_user_id,
                target: d.id
              });
            }
          }

          return { nodes, edges };
        }
      }
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = new URLSearchParams();
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (parentId) params.set('parentId', parentId);

      const raw = await this.get<{ nodes: UserTreeNode[]; edges: UserTreeEdge[] }>(
        `/users/tree?${params.toString()}`
      );

      const nodes: TreeNode[] = raw.nodes.map((n) => {
        const edge = raw.edges.find((e) => e.target === n.id);
        const parent = edge ? edge.source : undefined;
        const tierLabel: Tier = (n.tier?.toUpperCase() as Tier) || 'F2';

        return {
          ...n,
          tierLabel,
          type: tierLabel,
          label: n.email,
          volume: 0,
          parentId: parent
        };
      });

      const edges = raw.edges.map((e) => ({
        ...e,
        id: `edge-${e.source}-${e.target}`
      }));

      return { nodes, edges };
    } catch {
      return brokerFallbackAdapter.getTree(parentId);
    }
  }

  /**
   * Fetch metrics (stats + chart) for a specific node or full tree.
   */
  async getMetrics(
    brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period
  ): Promise<MetricsResponse> {
    try {
      const res = await fetch(
        '/api/wallet/analytics/overview/00000000-0000-0000-0000-000000005101/10000000-0000-0000-0000-000000000001'
      );
      if (res.ok) {
        const body = await res.json();
        const metrics = body?.data?.metrics || body?.metrics;
        const comm = body?.data?.commission || body?.commission;
        if (metrics) {
          const stats = {
            volume: Number(metrics.totalVolume) || 0,
            rebate: Number(comm?.total) || 0,
            label: 'Total Volume & Commission'
          };
          const chart = Array.isArray(comm?.points)
            ? comm.points.map((p: { date: string; value?: number | string }) => ({
                name: p.date,
                volume: Number(p.value) * 10,
                profit: Number(p.value)
              }))
            : [];
          return { stats, chart };
        }
      }
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = new URLSearchParams({ period });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      return await this.get<MetricsResponse>(`/users/metrics?${params}`);
    } catch {
      return brokerFallbackAdapter.getMetrics(nodeId, period);
    }
  }

  /**
   * Fetch rebate transactions list + chart data with search & pagination.
   */
  async getTransactions(
    brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period,
    search?: string,
    page: number = 1,
    limit: number = 20
  ): Promise<TransactionsResponse> {
    try {
      const res = await fetch(
        '/api/wallet/trades/00000000-0000-0000-0000-000000005101/10000000-0000-0000-0000-000000000001'
      );
      if (res.ok) {
        const body = await res.json();
        const trades = body?.data;
        if (Array.isArray(trades) && trades.length > 0) {
          let transactions: Transaction[] = trades.map((t: RawWalletTrade) => {
            const closeDate = t.closeTime ? new Date(t.closeTime) : new Date();
            const rebate = Number(t.rebateUsd) || 0;
            const lots = Number(t.lots) || 0;
            return {
              id: `TX-${t.ticket}`,
              userId: t.tradingAccountNumber || 'MT5',
              userLabel: t.tradingAccountNumber
                ? `Trader (${t.tradingAccountNumber})`
                : 'Trader F2',
              volume: lots * 1000,
              rebate: rebate,
              createdAt: closeDate.toISOString().slice(0, 10),
              quarter: `Q${Math.floor(closeDate.getMonth() / 3) + 1}`,
              month: closeDate.toLocaleString('en-US', { month: 'short' }),
              year: closeDate.getFullYear()
            };
          });

          if (nodeId) {
            transactions = transactions.filter(
              (tx) =>
                tx.userId === nodeId || tx.userLabel.toLowerCase().includes(nodeId.toLowerCase())
            );
          }
          if (search && search.trim()) {
            const q = search.trim().toLowerCase();
            transactions = transactions.filter(
              (tx) => tx.id.toLowerCase().includes(q) || tx.userLabel.toLowerCase().includes(q)
            );
          }

          // Build dynamic chart points from real trade history
          const dayMap = new Map<string, { volume: number; profit: number }>();
          for (const tx of transactions) {
            const dateStr = tx.createdAt;
            const existing = dayMap.get(dateStr) || { volume: 0, profit: 0 };
            existing.volume += tx.volume;
            existing.profit += tx.rebate;
            dayMap.set(dateStr, existing);
          }

          const chart = Array.from(dayMap.entries()).map(([name, val]) => ({
            name,
            volume: val.volume,
            profit: val.profit
          }));

          return { transactions, chart };
        }
      }
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = new URLSearchParams({
        period,
        page: page.toString(),
        limit: limit.toString()
      });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      if (search) params.set('search', search);

      return await this.get<TransactionsResponse>(`/rebates?${params.toString()}`);
    } catch {
      return brokerFallbackAdapter.getTransactions(nodeId, period, search);
    }
  }
}

export const brokerService = new BrokerService();
