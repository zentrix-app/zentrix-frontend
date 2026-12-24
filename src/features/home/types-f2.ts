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
  // Null while no endpoint lists the trader's accounts
  accounts: TradingAccount[] | null;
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
