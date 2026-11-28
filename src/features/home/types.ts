import type { ZAvatarTone } from '@/components/zentrix/primitives';

export enum HomePeriodEnum {
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year'
}
export type HomePeriod = HomePeriodEnum | 'week' | 'month' | 'year';
export const HomePeriod = HomePeriodEnum;

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type ClawbackReason = 'scalping';

export interface HomeGreeting {
  name: string;
  weekday: Weekday;
  date: string;
  month: number;
  previousMonth: number;
}

export interface CommissionPoint {
  date: string;
  weekday: Weekday;
  value: number;
  previousDate: string;
  previousValue: number;
  isToday?: boolean;
}

export interface CommissionSummary {
  total: number;
  currency: string;
  changePct: number;
  today: number;
  avgPerDay: number;
  points: CommissionPoint[];
  // Upper bound of the chart's value axis
  chartMax?: number;
}

export interface PendingWithdrawal {
  id: string;
  amount: number;
  asset: string;
  confirmations: number;
  requiredConfirmations: number;
  etaSeconds: number;
}

export interface WalletSummary {
  balance: number;
  currency: string;
  network: string;
  pending?: PendingWithdrawal;
  processing: number;
  withdrawnTotal: number;
}

// Null change/delta fields mean the backend does not provide them yet
export interface TreeStats {
  volumeLots: number;
  volumeChangePct: number | null;
  volumeSeries: number[];
  paidTotal: number;
  paidCurrency: string;
  paidChangePct: number | null;
  paidSeries: number[];
  members: number;
  f1Count: number;
  f2Count: number;
  membersDelta: number | null;
  membersSeries: number[];
}

export interface CommissionSplit {
  total: number;
  currency: string;
  sampleTicket: string;
  you: { amount: number; pct: number };
  f1: { count: number; amount: number; pct: number };
  f2: { count: number; amount: number; pct: number };
}

export type ActionItem =
  | { id: string; kind: 'unlinked'; count: number; keepPct: number }
  | { id: string; kind: 'idleTraders'; count: number }
  | { id: string; kind: 'invite'; code: string; linkedThisMonth: number }
  | {
      id: string;
      kind: 'clawback';
      amount: number;
      currency: string;
      ticket: string;
      reason: ClawbackReason;
    }
  | {
      id: string;
      kind: 'withdrawal';
      amount: number;
      asset: string;
      confirmations: number;
      requiredConfirmations: number;
    };

export interface TopAgent {
  id: string;
  name: string;
  initials: string;
  tone: ZAvatarTone;
  r1Rate: number;
  lots: number;
  keepAmount: number;
}

export type ActivityTime =
  | { type: 'minutes'; value: number }
  | { type: 'hours'; value: number }
  | { type: 'date'; value: string };

export type ActivityItem =
  | {
      id: string;
      kind: 'commission';
      amount: number;
      currency: string;
      ticket: string;
      trader: string;
      time: ActivityTime;
    }
  | {
      id: string;
      kind: 'linked';
      trader: string;
      agent: string;
      time: ActivityTime;
    }
  | { id: string; kind: 'joinedBranch'; trader: string; time: ActivityTime }
  | {
      id: string;
      kind: 'r2Saved';
      rate: number;
      effectiveDate: string;
      time: ActivityTime;
    }
  | {
      id: string;
      kind: 'clawback';
      amount: number;
      currency: string;
      ticket: string;
      reason: ClawbackReason;
      time: ActivityTime;
    }
  | {
      id: string;
      kind: 'withdrawal';
      withdrawalId: string;
      amount: number;
      asset: string;
      confirmations: number;
      time: ActivityTime;
    }
  | {
      id: string;
      kind: 'r1Saved';
      agent: string;
      rate: number;
      effectiveDate: string;
      time: ActivityTime;
    };

export interface HomeOverview {
  greeting: HomeGreeting;
  commission: CommissionSummary;
  wallet: WalletSummary;
  stats: TreeStats;
  split: CommissionSplit;
  actions: ActionItem[];
  topAgents: TopAgent[];
  activity: ActivityItem[];
}

/* ---------- F1 (sub-IB) ---------- */

export interface F1BranchStats {
  volumeLots: number;
  volumeChangePct: number | null;
  volumeSeries: number[];
  branchTotal: number;
  branchChangePct: number | null;
  branchSeries: number[];
  traders: number;
  tradersActive: number | null;
  linkedThisMonth: number | null;
  tradersSeries: number[];
}

export interface F1BranchSplit {
  total: number;
  currency: string;
  sampleTicket: string;
  r2Rate: number;
  you: { amount: number; pct: number };
  traders: { count: number; amount: number; pct: number };
}

export interface TopTrader {
  id: string;
  name: string;
  initials: string;
  tone: ZAvatarTone;
  lots: number;
  traderAmount: number;
  keepAmount: number;
  isNew?: boolean;
}

export interface F1HomeOverview {
  greeting: HomeGreeting;
  commission: CommissionSummary;
  wallet: WalletSummary;
  stats: F1BranchStats;
  split: F1BranchSplit;
  actions: ActionItem[];
  topTraders: TopTrader[];
  activity: ActivityItem[];
}

/* ---------- F2 (trader) ---------- */

export enum TradingPlatformEnum {
  MT4 = 'MT4',
  MT5 = 'MT5'
}
export type TradingPlatform = TradingPlatformEnum | 'MT4' | 'MT5';
export const TradingPlatform = TradingPlatformEnum;

export interface TradingAccount {
  id: string;
  platform: TradingPlatform;
  number: string;
  type: string;
  currency: string;
  status: 'active' | 'archived';
}

export enum RecentTradeStatusEnum {
  RECEIVED = 'received',
  CLAWBACK = 'clawback',
  PARTIAL_CLAWBACK = 'partialClawback'
}
export type RecentTradeStatus = RecentTradeStatusEnum | 'received' | 'clawback' | 'partialClawback';
export const RecentTradeStatus = RecentTradeStatusEnum;

export interface RecentTrade {
  id: string;
  ticket: string;
  account: string;
  // Omitted for clawback rows
  symbol?: string;
  lots?: number;
  closedAt: string;
  rebate: number;
  status: RecentTradeStatus;
  detailTicket?: string;
}

export interface NegativeBalance {
  amount: number;
  currency: string;
  // Latest clawback ticket, when one is in the recent trades
  ticket?: string;
}

// received/clawedBack stay undefined until the backend reports them
export interface F2RebateSummary extends CommissionSummary {
  received?: number;
  clawedBack?: number;
}

export interface F2HomeOverview {
  greeting: HomeGreeting;
  rebate: F2RebateSummary;
  wallet: WalletSummary;
  negativeBalance: NegativeBalance | null;
  stats: {
    volumeLots: number;
    volumeChangePct: number | null;
    volumeSeries: number[];
    withdrawnTotal: number;
    currency: string;
  };
  // Null while no endpoint exposes the trader's own F1 link
  agent: { code: string; since: string } | null;
  accounts: TradingAccount[];
  trades: RecentTrade[];
}

/* ---------- F2 not linked to an agent ---------- */

export interface F2UnlinkedHomeOverview {
  greeting: HomeGreeting;
  volumeLots: number;
  volumeSeries: number[];
  rebate: number;
  available: number;
  withdrawnTotal: number;
  currency: string;
}
