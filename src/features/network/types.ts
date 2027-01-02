export enum NetworkRole {
  F1 = 'F1',
  F2 = 'F2'
}

/** A deal that is missing for the signed-in member; a missing rate counts as 0%. */
export enum RateGap {
  NO_R1 = 'noR1',
  NO_R2 = 'noR2',
  // All an F2 is told: neither the rate nor whose deal it is
  NO_REBATE = 'noRebate'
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

export type NetworkAvatarTone = 1 | 2 | 3 | 4 | 5;

// In every figure below null means the API gives this viewer no value; it renders as '—'

/**
 * All-time amounts of one set of trades, net of clawbacks and in whole cents.
 * branch = agent + trader; for an F0 viewer also total = mine + branch.
 */
export interface MoneyFlow {
  trades: number;
  lots: number;
  total: number;
  branch: number;
  agent: number;
  trader: number;
  mine: number;
}

// Last 30 days of the whole network; a change is null without an earlier period to compare with
export interface NetworkPeriod {
  // The F0's own commission after recalls
  kept: number | null;
  keptChangePercent: number | null;
  lots: number | null;
  lotsChangePercent: number | null;
  traders: number | null;
  activeTraders: number | null;
  // The recalled part of the rebate to share
  clawback: number | null;
}

export interface NetworkRoot {
  initials: string;
  // All-time lots of every member
  lots: number | null;
  // The F0's own commission
  kept: number | null;
}

export interface NetworkTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number | null;
  received: number | null;
  isNew: boolean;
  // False for a member the broker reported who never opened Zentrix
  signedIn: boolean;
  email: string;
  // Exchange trading account number
  account: string;
}

// Trader the broker's data puts under no agent; the F0 keeps 100%
export interface UnlinkedTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number | null;
  youKeep: number | null;
  isNew: boolean;
  signedIn: boolean;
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
  signedIn: boolean;
  email: string;
  // Exchange trading account number
  account: string;
  joinedAt: string;
  lots: number | null;
  // Active R1 share in percent; null when no deal is set yet
  r1: number | null;
  // Rate pre-filled in the deal editor, if any
  draftR1: number | null;
  // Rebate to share from the branch: branchReceived + youKeep
  branchPaid: number | null;
  // What the F1 and the traders got together
  branchReceived: number | null;
  // The F1's own part of it
  agentReceived: number | null;
  // The F0's cut of this branch
  youKeep: number | null;
  // Active R2 share in percent; null when no deal is set yet
  r2: number | null;
  traderCount: number;
  traders: NetworkTrader[];
  // Null when it could not be loaded
  history: R1HistoryEntry[] | null;
}

export interface NetworkOverview {
  root: NetworkRoot;
  agents: F1Agent[];
  unlinked: UnlinkedTrader[];
  r1Presets: number[];
  defaultAgentId: string;
}

// F1 "my branch" view: only the F1 → F2 branch, nothing about F0

/** All-time figures; the amounts cover every trade that paid the F1. */
export interface BranchStats {
  traders: number;
  linkedThisMonth: number;
  activeTraders: number;
  totalLots: number | null;
  branchReceived: number | null;
  youKeep: number | null;
}

export interface BranchTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number | null;
  branchReceived: number | null;
  traderReceived: number | null;
  youKeep: number | null;
  hasTrades: boolean;
  isNew: boolean;
  signedIn: boolean;
  email: string;
  account: string;
}

// Tree root of the F1 view: the F1 themself
export interface BranchRoot {
  initials: string;
  lots: number | null;
  branchReceived: number | null;
  youKeep: number | null;
}

export type R2HistoryEntry = R1HistoryEntry;

export interface BranchOverview {
  stats: BranchStats;
  root: BranchRoot;
  traders: BranchTrader[];
  // Active R2 share in percent, common to every F2; null when no deal is set yet
  r2: number | null;
  // Rate pre-filled in the R2 editor, if any
  draftR2: number | null;
  r2Presets: number[];
  // Null when it could not be loaded
  history: R2HistoryEntry[] | null;
}
