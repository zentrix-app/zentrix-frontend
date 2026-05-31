// ============================================================
// ZENTRIX CRM - Exchange Manager API Types
// ============================================================

import type { Tier, Period } from '@/constants/exchange-manager';

// ---------- Shared Types ----------

export type { Tier, Period };

export interface TreeNode {
  id: string;
  type: Tier;
  label: string;
  volume: number;
  parentId?: string;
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

export interface ExchangeSummary {
  id: string;
  name: string;
  tier: Tier;
  summary: {
    totalVolume: number;
    totalRebate: number;
    memberCount: { f1: number; f2: number };
  };
}

export interface ExchangesResponse {
  exchanges: ExchangeSummary[];
  exchangesCards: import('@/constants/exchange-manager').ExchangeCard[];
}

// ---------- API Error ----------

export interface ApiError {
  message: string;
  statusCode: number;
}
