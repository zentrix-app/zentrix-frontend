import type { ZAvatarTone } from '@/components/zentrix/primitives';
import type {
  ActionItem,
  ActivityItem,
  CommissionSummary,
  HomeGreeting,
  WalletSummary
} from './types';

// Null change/count fields mean the backend does not provide them yet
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
  // Null while no R2 deal exists
  r2Rate: number | null;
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
