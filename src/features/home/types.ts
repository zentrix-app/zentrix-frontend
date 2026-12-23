import type { ZAvatarTone } from '@/components/zentrix/primitives';
import { ClawbackReason } from '@/config/constants';
import type { Weekday } from './enums';

export {
  Weekday,
  HomePeriod,
  TradingPlatform,
  RecentTradeStatus,
  TradingAccountStatus,
  ActionKind
} from './enums';
export { ClawbackReason };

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
  // Null when the previous period had no commission to compare with
  changePct: number | null;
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
  | { id: string; kind: 'invite'; code: string; linkedThisMonth: number | null }
  | {
      id: string;
      kind: 'clawback';
      amount: number;
      currency: string;
      ticket: string;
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
  // Null while no R1 deal exists
  r1Rate: number | null;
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

export type { F1BranchStats, F1BranchSplit, TopTrader, F1HomeOverview } from './types-f1';
export type {
  TradingAccount,
  RecentTrade,
  NegativeBalance,
  F2RebateSummary,
  F2HomeOverview,
  F2UnlinkedHomeOverview
} from './types-f2';
