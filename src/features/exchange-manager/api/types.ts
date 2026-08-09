// ============================================================
// ZENTRIX CRM - Exchange Manager API Types
// Aligned with NestJS backend response shapes
// ============================================================

import type { Tier, Period, ExchangeCard } from '@/constants/exchange-manager';
import type { BrokerProfile } from '@/types/api/brokers';
import type { TreeNode as UserTreeNode, TreeEdge as UserTreeEdge } from '@/types/api/users';

// ---------- Re-exports ----------

export type { Tier, Period };

// ---------- Broker (replaces "Exchange") ----------

/**
 * BrokerSummary extends backend BrokerProfile.
 * `slug` is the primary identifier used in all subsequent API calls.
 */
export type BrokerSummary = BrokerProfile;

export interface BrokersResponse {
  brokers: BrokerSummary[];
  exchangesCards: ExchangeCard[];
}

// ---------- Tree (referral network) ----------

/**
 * TreeNode from GET /users/tree — each node is a user in the referral tree.
 */
export interface TreeNode extends UserTreeNode {
  /** tier uppercase for UI compatibility: 'f0' → 'F0' */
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

// ---------- Metrics ----------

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

// ---------- Transactions (Rebate Events) ----------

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
