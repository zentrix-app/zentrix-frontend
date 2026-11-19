export interface WalletBalances {
  available: number;
  processing: number;
  withdrawn: number;
}

export interface WithdrawConfig {
  minAmount: number;
  networkFee: number;
}

export interface PayoutWallet {
  address: string;
  verified: boolean;
}

export type WithdrawalStepKey = 'created' | 'broadcast' | 'confirming' | 'completed';

export type WithdrawalStepState = 'done' | 'active' | 'pending';

export interface WithdrawalStep {
  key: WithdrawalStepKey;
  state: WithdrawalStepState;
  // Display time (HH:mm) when the step finished
  time?: string;
  txHash?: string;
}

export interface Confirmations {
  done: number;
  required: number;
}

export interface RunningWithdrawal {
  code: string;
  amount: number;
  received: number;
  confirmations: Confirmations;
  steps: WithdrawalStep[];
}

export type WithdrawalStatus = 'confirming' | 'success' | 'failedRefunded' | 'failedBeforeSend';

export interface WithdrawalRecord {
  code: string;
  createdAt: string;
  amount: number;
  received: number;
  status: WithdrawalStatus;
  confirmations?: Confirmations;
  txHash: string | null;
}

export type WithdrawalFilter = 'all' | 'running' | 'failed';

// Latest broker clawback that hit the available balance
export interface WalletClawback {
  reference: string;
  ticket: string;
  amount: number;
}

// Why the form cannot create a withdrawal right now
export type WithdrawLock = 'negative' | 'noWallet' | 'unlinked';

export interface WalletCenterData {
  balances: WalletBalances;
  config: WithdrawConfig;
  // Null until a BEP-20 wallet is verified in Settings
  payoutWallet: PayoutWallet | null;
  agentLinked: boolean;
  running: RunningWithdrawal | null;
  lastClawback: WalletClawback | null;
  history: WithdrawalRecord[];
}
