import {
  EXCHANGES_CARDS,
  type ExchangeCard,
  type Period,
  type Tier
} from '@/features/exchange-manager/constants';
import { brokerFallbackAdapter } from '@/features/exchange-manager/api/fallback';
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

// ---------- Service Class extending BaseService with Isolated Mock Fallbacks ----------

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
      return brokerFallbackAdapter.getBrokers();
    }
  }

  /**
   * Fetch referral tree structure for a broker (with support for parentId lazy loading).
   * Connects to backend or falls back to isolated adapter.
   */
  async getTree(brokerSlug: string | null, parentId?: string): Promise<TreeResponse> {
    try {
      const params = new URLSearchParams();
      if (brokerSlug) params.set('brokerSlug', brokerSlug);
      if (parentId) params.set('parentId', parentId);

      const raw = await this.get<{ nodes: UserTreeNode[]; edges: UserTreeEdge[] }>(
        `/users/tree?${params.toString()}`
      );

      const nodes = raw.nodes.map((n) => {
        const edge = raw.edges.find((e) => e.target === n.id);
        const parent = edge ? edge.source : undefined;
        const tierLabel = n.tier.toUpperCase() as TreeResponse['nodes'][number]['tierLabel'];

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
