import type { ExchangeCard, Period, Tier } from '../constants';

export type { Period, Tier, ExchangeCard };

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

export type BrokerSummary = BrokerProfile;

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
