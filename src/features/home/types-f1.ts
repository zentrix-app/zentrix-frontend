import type { ZAvatarTone } from '@/components/zentrix/primitives';
import type {
  ActionItem,
  ActivityItem,
  CommissionSummary,
  HomeGreeting,
  WalletSummary
} from './types';

export interface F1BranchStats {
  volumeLots: number;
  volumeChangePct: number;
  volumeSeries: number[];
  branchTotal: number;
  branchChangePct: number;
  branchSeries: number[];
  traders: number;
  tradersActive: number;
  linkedThisMonth: number;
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
