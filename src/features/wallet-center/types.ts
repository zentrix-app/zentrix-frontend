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
  id?: string;
  address: string;
  verified: boolean;
}

export enum WithdrawalStepKey {
  CREATED = 'created',
  BROADCAST = 'broadcast',
  CONFIRMING = 'confirming',
  COMPLETED = 'completed'
}

export enum WithdrawalStepState {
  DONE = 'done',
  ACTIVE = 'active',
  PENDING = 'pending'
}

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

export enum WithdrawalStatus {
  CONFIRMING = 'confirming',
  SUCCESS = 'success',
  FAILED_REFUNDED = 'failedRefunded',
  FAILED_BEFORE_SEND = 'failedBeforeSend'
}

export interface WithdrawalRecord {
  id: string;
  code: string;
  createdAt: string;
  amount: number;
  received: number;
  status: WithdrawalStatus;
  confirmations?: Confirmations;
  txHash: string | null;
}

export enum WithdrawalFilter {
  ALL = 'all',
  RUNNING = 'running',
  FAILED = 'failed'
}

// Latest broker clawback that hit the available balance
export interface WalletClawback {
  reference: string;
  ticket: string;
  amount: number;
}

// Why the form cannot create a withdrawal right now
export enum WithdrawLock {
  NEGATIVE = 'negative',
  NO_WALLET = 'noWallet',
  UNLINKED = 'unlinked'
}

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

// ---------------------------------------------------------------------------
// DTOs & Service Contracts
// ---------------------------------------------------------------------------

export interface WalletBalanceDto {
  tenantId: string;
  userId: string;
  currency: string;
  availableBalance: number;
  pendingBalance: number;
  totalWithdrawn: number;
  updatedAt?: string;
}

export enum ChainType {
  EVM = 'EVM'
}

export interface PayoutWalletDto {
  id: string;
  userId: string;
  chainType: ChainType;
  address: string;
  isDefault: boolean;
  verified?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreatePayoutWalletPayload {
  chainType: ChainType;
  address: string;
  isDefault?: boolean;
}

export enum WithdrawalDtoStatus {
  REQUESTED = 'REQUESTED',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  PENDING = 'PENDING',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}

export interface WithdrawalRecordDto {
  id: string;
  tenantId: string;
  userId: string;
  payoutWalletId: string;
  payoutAddress?: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  status?: WithdrawalDtoStatus;
  txHash?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateWithdrawalPayload {
  tenantId?: string;
  tenantUserId?: string;
  amount: number;
  userWalletId?: string;
  payoutWalletId?: string;
  walletAddress?: string;
  idempotencyKey?: string;
}

export interface CreateWithdrawalResponseDto {
  id: string;
  status?: WithdrawalDtoStatus;
  amount: number;
  fee: number;
  netAmount: number;
  payoutWalletId: string;
  createdAt: string;
}
