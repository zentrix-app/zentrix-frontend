export enum TierEnum {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}
export type Tier = TierEnum | 'F0' | 'F1' | 'F2';
export const Tier = TierEnum;

export enum PeriodEnum {
  DAY = 'day',
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year'
}
export type Period = PeriodEnum | 'day' | 'month' | 'quarter' | 'year';
export const Period = PeriodEnum;

export interface ExchangeCard {
  id: string;
  name: string;
  logo: string;
  bgColor: string;
  accentColor: string;
  status: 'active' | 'pending' | 'rejected' | 'none';
  accountsCount: number;
  volumeWeekly: string;
  commissionRate: string;
}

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

export interface TreeNode {
  id: string;
  type: Tier;
  label: string;
  volume: number;
  parentId?: string;
  email?: string;
  tier?: Tier;
  tierLabel?: Tier;
  rebateRate?: number;
  walletAddress?: string | null;
}

export interface TreeEdge {
  id: string;
  source: string;
  target: string;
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
  // Lots; absent when the backend series has no volume
  volume?: number;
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
  // Lots traded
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
