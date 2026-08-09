import {
  CHART_DATA,
  EXCHANGES_CARDS,
  F0_TREE,
  NODE_STATS,
  TRANSACTIONS,
  type ExchangeCard,
  type Period,
  type Tier
} from '@/features/exchange-manager/constants';
import { BaseService } from './base.service';

// ---------- Types ----------

export interface BrokerWallet {
  walletId: string;
  walletType: 'treasury' | 'relay_fund';
  walletAddress: string;
  label: string | null;
  isActive: boolean;
}

export interface BrokerProfile {
  brokerId: string;
  name: string;
  slug: string;
  webhookUrl: string | null;
  refApiUrl: string | null;
  isActive: boolean;
  wallets: BrokerWallet[];
}

export interface UserTreeNode {
  id: string;
  email: string;
  tier: Tier;
  rebateRate: number;
  walletAddress: string | null;
}

export interface UserTreeEdge {
  source: string;
  target: string;
}

// ---------- Re-exports & Types ----------

export type { Period, Tier };
export type BrokerSummary = BrokerProfile;

export interface BrokersResponse {
  brokers: BrokerSummary[];
  exchangesCards: ExchangeCard[];
}

export interface TreeNode extends UserTreeNode {
  tierLabel: Tier;
  type: Tier;
  label: string;
  volume: number;
  parentId?: string;
}

export interface TreeEdge extends UserTreeEdge {
  id: string;
}

export interface TreeResponse {
  nodes: TreeNode[];
  edges: TreeEdge[];
}

export interface StatsData {
  volume: number;
  rebate: number;
  label: string;
}

export interface ChartDataPoint {
  name: string;
  volume: number;
  profit: number;
}

export interface MetricsResponse {
  stats: StatsData;
  chart: ChartDataPoint[];
}

export interface Transaction {
  id: string;
  userId: string;
  userLabel: string;
  volume: number;
  rebate: number;
  createdAt: string;
  quarter: string;
  month: string;
  year: number;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  chart: ChartDataPoint[];
}

// ---------- Service Class extending BaseService with Smart Mock Fallbacks ----------

export class BrokerService extends BaseService {
  constructor() {
    super('/api/broker');
  }

  /**
   * Fetch all active brokers (with fallback to mock cards).
   */
  async getBrokers(): Promise<BrokersResponse> {
    try {
      const brokers = await this.get<BrokerSummary[]>('/brokers');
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
    } catch {
      // Mock Fallback when backend is not live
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
    }
  }

  /**
   * Fetch referral tree structure for a broker (with fallback to F0/F1 tree mock).
   */
  async getTree(brokerSlug: string | null): Promise<TreeResponse> {
    try {
      const params = brokerSlug ? `?brokerSlug=${brokerSlug}` : '';
      const raw = await this.get<{ nodes: UserTreeNode[]; edges: UserTreeEdge[] }>(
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
          volume: 0,
          parentId
        };
      });

      const edges = raw.edges.map((e) => ({
        ...e,
        id: `edge-${e.source}-${e.target}`
      }));

      return { nodes, edges };
    } catch {
      // Mock Fallback
      return F0_TREE as unknown as TreeResponse;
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
      const params = new URLSearchParams({ period });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      return await this.get<MetricsResponse>(`/users/metrics?${params}`);
    } catch {
      // Mock Fallback
      const targetNode = nodeId || 'F0';
      const stats = NODE_STATS[targetNode] || NODE_STATS['F0'];
      const chart = CHART_DATA[period] || CHART_DATA['day'];
      return { stats, chart };
    }
  }

  /**
   * Fetch rebate transactions list + chart data.
   */
  async getTransactions(
    brokerSlug: string | null,
    nodeId: string | undefined,
    period: Period
  ): Promise<TransactionsResponse> {
    try {
      const params = new URLSearchParams({ period });
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (nodeId) params.set('nodeId', nodeId);
      return await this.get<TransactionsResponse>(`/rebates?${params}`);
    } catch {
      // Mock Fallback
      const filteredTransactions = nodeId
        ? TRANSACTIONS.filter((t) => t.userId === nodeId)
        : TRANSACTIONS;

      const chart = CHART_DATA[period] || CHART_DATA['day'];
      return { transactions: filteredTransactions, chart };
    }
  }
}

export const brokerService = new BrokerService();
