export enum NetworkRole {
  F1 = 'F1',
  F2 = 'F2'
}

export interface SetR1Payload {
  tenantId: string;
  f0TenantUserId: string;
  f1TenantUserId: string;
  rate: string;
}

export interface SetR2Payload {
  tenantId: string;
  f1TenantUserId: string;
  rate: string;
}

export interface LinkReferralPayload {
  tenantId: string;
  tenantUserId: string;
  referralCode: string;
}

export type NetworkAvatarTone = 1 | 2 | 3 | 4 | 5;

export interface NetworkStats {
  members: number;
  f1Agents: number;
  f2Traders: number;
  unlinked: number;
  monthLots: number;
}

export interface NetworkRoot {
  initials: string;
  lots: number;
  kept: number;
}

export interface NetworkTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number;
  received: number;
  isNew: boolean;
  tradeId: string;
  email: string;
  // Exchange trading account number
  account: string;
}

// Trader under the F0's exchange account without an F1 code; the F0 keeps 100%
export interface UnlinkedTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number;
  youKeep: number;
  isNew: boolean;
  email: string;
  account: string;
}

export interface R1HistoryEntry {
  rate: number;
  // ISO dates (yyyy-mm-dd); `to` is null for the active deal
  from: string;
  to: string | null;
}

export interface F1Agent {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  tone: NetworkAvatarTone;
  code: string;
  email: string;
  joinedAt: string;
  lots: number;
  // Active R1 share in percent; null when no deal is set yet
  r1: number | null;
  // Rate pre-filled in the deal editor, if any
  draftR1: number | null;
  branchPaid: number;
  agentReceived: number;
  youKeep: number;
  // Active R2 share in percent; null when no deal is set yet
  r2: number | null;
  traderCount: number;
  traders: NetworkTrader[];
  history: R1HistoryEntry[];
}

export interface NetworkOverview {
  stats: NetworkStats;
  root: NetworkRoot;
  agents: F1Agent[];
  unlinked: UnlinkedTrader[];
  r1Presets: number[];
  defaultAgentId: string;
}

// F1 "my branch" view: only the F1 → F2 branch, nothing about F0

export interface BranchStats {
  traders: number;
  activeTraders: number;
  monthLots: number;
  branchReceived: number;
  youKeep: number;
}

export interface BranchTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number;
  branchReceived: number;
  traderReceived: number;
  youKeep: number;
  hasTrades: boolean;
  isNew: boolean;
  // Trade detail link target; null when there is no trade to open
  tradeId: string | null;
  email: string;
  account: string;
}

// Tree root of the F1 view: the F1 themself
export interface BranchRoot {
  initials: string;
  code: string;
  lots: number;
  branchReceived: number;
  youKeep: number;
}

export type R2HistoryEntry = R1HistoryEntry;

export interface BranchReferral {
  code: string;
  linkedThisMonth: number;
}

export interface BranchOverview {
  stats: BranchStats;
  root: BranchRoot;
  traders: BranchTrader[];
  // Active R2 share in percent, common to every F2; null when no deal is set yet
  r2: number | null;
  // Rate pre-filled in the R2 editor, if any
  draftR2: number | null;
  r2Presets: number[];
  history: R2HistoryEntry[];
  referral: BranchReferral;
}
