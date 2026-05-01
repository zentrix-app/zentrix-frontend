import type { UserTier } from './domain';

export interface FlowNode {
  id: string;
  name: string;
  type: 'broker' | UserTier;
  totalRebate?: number;
}

export interface FlowLink {
  source: string;
  target: string;
  value: number; // USDT amount
}

export interface FlowData {
  nodes: FlowNode[];
  links: FlowLink[];
}

export interface TierSummary {
  tier: UserTier;
  userCount: number;
  totalVolume: number; // lots
  totalRebate: number; // USDT
  pendingCount: number;
  pendingAmount: number;
}