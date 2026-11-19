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
  joinedAt: string;
  lots: number;
  // Active R1 share in percent; null when no deal is set yet
  r1: number | null;
  // Rate pre-filled in the deal editor, if any
  draftR1: number | null;
  branchPaid: number;
  agentReceived: number;
  youKeep: number;
  r2: number;
  traderCount: number;
  traders: NetworkTrader[];
  history: R1HistoryEntry[];
}

export interface NetworkOverview {
  stats: NetworkStats;
  root: NetworkRoot;
  agents: F1Agent[];
  hiddenAgentCount: number;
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
}

export type R2HistoryEntry = R1HistoryEntry;

export interface BranchReferral {
  code: string;
  linkedThisMonth: number;
}

export interface BranchOverview {
  stats: BranchStats;
  traders: BranchTrader[];
  // Active R2 share in percent, common to every F2
  r2: number;
  // Rate pre-filled in the R2 editor, if any
  draftR2: number | null;
  r2Presets: number[];
  history: R2HistoryEntry[];
  referral: BranchReferral;
}
