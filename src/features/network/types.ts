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

export type NetworkAvatarTone = 1 | 2 | 3 | 4 | 5;

// In every figure below null means the API gives this viewer no value; it renders as '—'

/** What a rate is a percentage of; also the key of its wording under `network.rate`. */
export enum RateBase {
  // R1: of what the broker pays
  TOTAL = 'ofTotal',
  // R2: of what the branch receives, not of the broker's payment
  BRANCH = 'ofBranch'
}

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
  // Gross rebate the exchange took back
  clawback: number | null;
}

export interface NetworkRoot {
  initials: string;
}

export interface NetworkTrader {
  id: string;
  name: string;
  initials: string;
  tone: NetworkAvatarTone;
  lots: number | null;
  received: number | null;
  // Null when the backend sends no split yet
  flow: MoneyFlow | null;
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
  joinedAt: string;
  lots: number | null;
  // Active R1 share in percent; null when no deal is set yet
  r1: number | null;
  // Rate pre-filled in the deal editor, if any
  draftR1: number | null;
  // Null when the backend sends no split yet; the three figures below then come from older fields
  flow: MoneyFlow | null;
  // What the broker paid for the branch
  branchPaid: number | null;
  agentReceived: number | null;
  // The F0's cut of this branch
  youKeep: number | null;
  // Active R2 share in percent; null when no deal is set yet
  r2: number | null;
  traderCount: number;
  traders: NetworkTrader[];
  history: R1HistoryEntry[];
}

export interface NetworkOverview {
  root: NetworkRoot;
  agents: F1Agent[];
  unlinked: UnlinkedTrader[];
  r1Presets: number[];
  defaultAgentId: string;
}

// F1 "my branch" view: the F1's own line (broker payment, R1, R2), never the F0's share

/** All-time amounts of every trade that paid the F1. */
export interface BranchStats {
  traders: number;
  activeTraders: number;
  branchReceived: number | null;
  youKeep: number | null;
  // Parts of `branchReceived` that no trader row shows: own trades and traders who left
  own: number;
  former: number;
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
  // Null when the backend sends no split yet
  flow: MoneyFlow | null;
  signedIn: boolean;
  email: string;
  account: string;
}

export type R2HistoryEntry = R1HistoryEntry;

export interface BranchOverview {
  stats: BranchStats;
  traders: BranchTrader[];
  // The F1's R1: null without a deal, undefined when the backend does not tell
  receivedRate: number | null | undefined;
  // Active R2 share in percent, common to every F2; null when no deal is set yet
  r2: number | null;
  // Rate pre-filled in the R2 editor, if any
  draftR2: number | null;
  r2Presets: number[];
  history: R2HistoryEntry[];
}
