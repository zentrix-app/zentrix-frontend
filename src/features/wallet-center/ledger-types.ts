import type { ClawbackReason } from '@/config/constants';

// Agents earn commission, traders earn rebates; drives ledger wording
export enum IncomeKind {
  COMMISSION = 'commission',
  REBATE = 'rebate'
}

export enum LedgerEntryType {
  INCOME = 'income',
  // Held commission the broker has paid for
  RELEASE = 'release',
  CLAWBACK = 'clawback',
  WITHDRAW_HOLD = 'withdrawHold',
  WITHDRAW_SUCCESS = 'withdrawSuccess',
  WITHDRAW_REFUND = 'withdrawRefund',
  ADJUSTMENT = 'adjustment'
}

export enum LedgerFilter {
  ALL = 'all',
  INCOME = 'income',
  PAYOUT = 'payout',
  // Clawbacks and adjustments
  CORRECTION = 'correction'
}

export enum LedgerBucket {
  AVAILABLE = 'available',
  HELD = 'held',
  PROCESSING = 'processing'
}

export interface LedgerAmount {
  bucket: LedgerBucket;
  // Signed
  value: number;
}

export interface LedgerBalanceMove {
  change: number;
  after: number;
}

export interface LedgerEntry {
  id: string;
  // Display time (dd/MM/yyyy HH:mm)
  at: string;
  type: LedgerEntryType;
  // Ticket or withdrawal code shown in mono; empty when the entry has none
  reference: string;
  // Page of the trade the entry is about
  href?: string;
  clawbackReason: ClawbackReason | null;
  // Reason an admin typed for an adjustment
  note: string;
  held: LedgerBalanceMove;
  available: LedgerBalanceMove;
  processing: LedgerBalanceMove;
}
