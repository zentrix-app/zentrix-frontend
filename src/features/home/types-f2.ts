import type { CommissionSummary, HomeGreeting, WalletSummary } from './types';
import type { RecentTradeStatus, TradingAccountStatus, TradingPlatform } from './enums';

export interface TradingAccount {
  id: string;
  platform: TradingPlatform;
  number: string;
  type: string;
  currency: string;
  status: TradingAccountStatus;
}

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
  // Only tickets with mock detail link to the trade page
  detailTicket?: string;
}

export interface NegativeBalance {
  amount: number;
  currency: string;
  clawbackId: string;
  ticket: string;
}

export interface F2RebateSummary extends CommissionSummary {
  received: number;
  clawedBack: number;
}

export interface F2HomeOverview {
  greeting: HomeGreeting;
  rebate: F2RebateSummary;
  wallet: WalletSummary;
  negativeBalance: NegativeBalance | null;
  stats: {
    volumeLots: number;
    volumeChangePct: number;
    volumeSeries: number[];
    withdrawnTotal: number;
    currency: string;
  };
  agent: { code: string; since: string };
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
