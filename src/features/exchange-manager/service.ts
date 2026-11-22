import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { ACTIVE_TENANT } from '@/config/tenant';
import { EXCHANGES_CARDS } from './constants';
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

export class BrokerService extends BaseService {
  constructor() {
    super('/api/broker');
  }

  /**
   * Fetch all active brokers (with fallback to isolated mock adapter).
   * Matches Go backend: GET /api/v1/brokers
   */
  async getBrokers(options?: RequestOptions): Promise<BrokersResponse> {
    try {
      const brokers = await this.get<BrokerSummary[]>('', options);
      const exchangesCards: ExchangeCard[] =
        Array.isArray(brokers) && brokers.length > 0
          ? brokers.map((b) => ({
              id: b.slug,
              name: b.name,
              logo: b.name.charAt(0).toUpperCase(),
              bgColor: 'from-primary/10 to-primary/5',
              accentColor: 'text-primary border-primary/30 shadow-primary/10',
              status: b.isActive ? ('active' as const) : ('none' as const),
              accountsCount: 1,
              volumeWeekly: '$1,245,600',
              commissionRate: '45%'
            }))
          : EXCHANGES_CARDS;
      return { brokers, exchangesCards };
    } catch {
      return {
        brokers: [],
        exchangesCards: EXCHANGES_CARDS
      };
    }
  }

  /**
   * Fetch referral tree structure for a broker (with support for parentId lazy loading).
   * Connects to backend wallet tree endpoint or falls back to isolated adapter.
   */
  async getTree(
    brokerSlug: string | null,
    parentId?: string,
    options?: RequestOptions,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<TreeResponse> {
    try {
      const body = await this.get<any>(`/api/wallet/tree/${tenantId}/${tenantUserId}`, options);
      const treeData = body?.data ?? body;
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
      return { nodes: [], edges: [] };
    }
  }

  /**
   * Fetch metrics (stats + chart) for a specific node or full tree.
   */
  async getMetrics(
    brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period,
    options?: RequestOptions,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<MetricsResponse> {
    try {
      const body = await this.get<any>(
        `/api/wallet/analytics/overview/${tenantId}/${tenantUserId}`,
        options
      );
      const metrics = body?.data?.metrics || body?.metrics;
      const comm = body?.data?.commission || body?.commission;
      if (metrics) {
        const stats = {
          volume: Number(metrics.totalVolume) || 0,
          rebate: Number(comm?.total) || 0,
          label: 'Total Volume & Commission'
        };
        const chart = Array.isArray(comm?.points)
          ? comm.points.map((p: any) => ({
              name: p.date,
              volume: Number(p.value) * 10,
              profit: Number(p.value)
            }))
          : [];
        return { stats, chart };
      }
    } catch {
      // Non-fatal fallback
    }

    try {
      const params = new URLSearchParams({ period });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      return await this.get<MetricsResponse>(`/users/metrics?${params}`, options);
    } catch {
      return {
        stats: { volume: 0, rebate: 0, label: 'No Data' },
        chart: []
      };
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
    limit: number = 20,
    options?: RequestOptions,
    tenantId: string = ACTIVE_TENANT.id,
    tenantUserId: string = '10000000-0000-0000-0000-000000000001'
  ): Promise<TransactionsResponse> {
    try {
      const body = await this.get<any>(`/api/wallet/trades/${tenantId}/${tenantUserId}`, options);
      const trades = body?.data ?? body;
      if (Array.isArray(trades) && trades.length > 0) {
        let transactions: Transaction[] = trades.map((t: any) => {
          const closeDate = t.closeTime ? new Date(t.closeTime) : new Date();
          const rebate = Number(t.rebateUsd) || 0;
          const lots = Number(t.lots) || 0;
          return {
            id: `TX-${t.ticket}`,
            userId: t.tradingAccountNumber || 'MT5',
            userLabel: t.tradingAccountNumber ? `Trader (${t.tradingAccountNumber})` : 'Trader F2',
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

      return await this.get<TransactionsResponse>(`/rebates?${params.toString()}`, options);
    } catch {
      return { transactions: [], chart: [] };
    }
  }
}

export const brokerService = new BrokerService();
