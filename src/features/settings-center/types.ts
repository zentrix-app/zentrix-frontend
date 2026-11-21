// Agents earn commission, traders earn rebates; drives ledger wording
export type IncomeKind = 'commission' | 'rebate';

export type LedgerEntryType =
  | 'income'
  | 'clawback'
  | 'withdrawHold'
  | 'withdrawSuccess'
  | 'withdrawRefund';

// Filter buckets: earnings vs money leaving (withdrawals and exchange clawbacks)
export type LedgerCategory = 'income' | 'payout';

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
