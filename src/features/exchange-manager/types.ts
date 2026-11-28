import type { z } from 'zod';
import type { brokerSummarySchema, brokerWalletSchema } from './schema';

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

export type BrokerWallet = z.output<typeof brokerWalletSchema>;
export type BrokerSummary = z.output<typeof brokerSummarySchema>;
export type BrokerProfile = BrokerSummary;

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
