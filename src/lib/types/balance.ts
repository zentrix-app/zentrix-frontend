import type { UserTier } from './domain';

export interface PendingBalance {
  walletAddress: string;
  brokerId: string;
  brokerName: string;
  tier: UserTier;
  pendingCount: number;
  totalGross: number;
  totalFee: number;
  totalNet: number;
  nextExpiry: string;
}

export interface WalletBalance {
  walletAddress: string;
  balances: PendingBalance[];
  grandTotal: {
    gross: number;
    fee: number;
    net: number;
  };
}

export interface BalanceQuery {
  brokerId?: string;
  tier?: UserTier;
  limit: number;
  offset: number;
}