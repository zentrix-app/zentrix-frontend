import type { RateBase } from '@/features/network/types';

export enum Tier {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}
/** @deprecated Use `Tier`; kept for existing imports. */
export { Tier as TierEnum };

export enum Period {
  DAY = 'day',
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year'
}
/** @deprecated Use `Period`; kept for existing imports. */
export { Period as PeriodEnum };

export enum ExchangeCardStatus {
  ACTIVE = 'active',
  PENDING = 'pending',
  REJECTED = 'rejected',
  NONE = 'none'
}

export enum BrokerWalletType {
  TREASURY = 'treasury',
  RELAY_FUND = 'relay_fund'
}

export interface ExchangeCard {
  id: string;
  name: string;
  logo: string;
  bgColor: string;
  accentColor: string;
  status: ExchangeCardStatus;
  accountsCount: number | null;
  volumeWeekly: string;
  commissionRate: string;
}

export interface TreeNode {
  id: string;
  type: Tier;
  label: string;
  // Lots; null when the API sends none
  volume: number | null;
  parentId?: string;
  email?: string;
  tier?: Tier;
  tierLabel?: Tier;
  rebateRate?: number;
  // What `rebateRate` is a percentage of
  rateBase?: RateBase;
  // All-time amount the viewer keeps from this member; null when unknown, absent on the viewer
  viewerKeeps?: number | null;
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
  volume: number | null;
  rebate: number | null;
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
  tenantUserId?: string;
  userLabel: string;
  // Lots traded
  volume: number | null;
  rebate: number | null;
  createdAt: string;
  quarter: string;
  month: string;
  year: number;
}

export interface TransactionsResponse {
  transactions: Transaction[];
  chart: ChartDataPoint[];
}
