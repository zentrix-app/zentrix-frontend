// Agents earn commission, traders earn rebates; drives ledger wording
export enum IncomeKindEnum {
  COMMISSION = 'commission',
  REBATE = 'rebate'
}
export type IncomeKind = IncomeKindEnum | 'commission' | 'rebate';
export const IncomeKind = IncomeKindEnum;

export enum LedgerEntryTypeEnum {
  INCOME = 'income',
  CLAWBACK = 'clawback',
  WITHDRAW_HOLD = 'withdrawHold',
  WITHDRAW_SUCCESS = 'withdrawSuccess',
  WITHDRAW_REFUND = 'withdrawRefund'
}
export type LedgerEntryType =
  | LedgerEntryTypeEnum
  | 'income'
  | 'clawback'
  | 'withdrawHold'
  | 'withdrawSuccess'
  | 'withdrawRefund';
export const LedgerEntryType = LedgerEntryTypeEnum;

// Filter buckets: earnings vs money leaving (withdrawals and exchange clawbacks)
export enum LedgerCategoryEnum {
  INCOME = 'income',
  PAYOUT = 'payout'
}
export type LedgerCategory = LedgerCategoryEnum | 'income' | 'payout';
export const LedgerCategory = LedgerCategoryEnum;

export type LedgerFilter = 'all' | LedgerCategory;

export interface LedgerEntry {
  id: string;
  // Display time (dd/MM HH:mm)
  at: string;
  type: LedgerEntryType;
  // Ticket, withdrawal code or clawback reference shown in mono
  reference: string;
  availableChange: number;
  processingChange: number;
  availableAfter: number;
  processingAfter: number;
}

export interface PayoutWallet {
  address: string;
  verified: boolean;
}

export interface SettingsCenterData {
  incomeKind: IncomeKind;
  // Newest first
  ledger: LedgerEntry[];
  // Null until a BEP-20 wallet is verified by email OTP
  payoutWallet: PayoutWallet | null;
}
