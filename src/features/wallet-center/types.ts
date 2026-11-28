export interface WalletBalances {
  available: number;
  processing: number;
  withdrawn: number;
}

export interface WithdrawConfig {
  minAmount: number;
  // Gross per-request limit
  maxAmount: number;
  networkFee: number;
}

export interface PayoutWallet {
  id?: string;
  address: string;
  verified: boolean;
}

export enum WithdrawalStepKeyEnum {
  CREATED = 'created',
  BROADCAST = 'broadcast',
  CONFIRMING = 'confirming',
  COMPLETED = 'completed'
}
export type WithdrawalStepKey =
  | WithdrawalStepKeyEnum
  | 'created'
  | 'broadcast'
  | 'confirming'
  | 'completed';
export const WithdrawalStepKey = WithdrawalStepKeyEnum;

export enum WithdrawalStepStateEnum {
  DONE = 'done',
  ACTIVE = 'active',
  PENDING = 'pending'
}
export type WithdrawalStepState = WithdrawalStepStateEnum | 'done' | 'active' | 'pending';
export const WithdrawalStepState = WithdrawalStepStateEnum;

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
  // Backend exposes no live block count, so this stays undefined until it does
  confirmations?: Confirmations;
  underReview: boolean;
  steps: WithdrawalStep[];
}

export enum WithdrawalStatusEnum {
  CONFIRMING = 'confirming',
  UNDER_REVIEW = 'underReview',
  SUCCESS = 'success',
  FAILED_REFUNDED = 'failedRefunded',
  FAILED_BEFORE_SEND = 'failedBeforeSend'
}
export type WithdrawalStatus =
  | WithdrawalStatusEnum
  | 'confirming'
  | 'underReview'
  | 'success'
  | 'failedRefunded'
  | 'failedBeforeSend';
export const WithdrawalStatus = WithdrawalStatusEnum;

export enum WithdrawalRefundReasonEnum {
  DAILY_LIMIT = 'dailyLimit'
}
export type WithdrawalRefundReason = WithdrawalRefundReasonEnum | 'dailyLimit';

export interface WithdrawalRecord {
  id: string;
  code: string;
  createdAt: string;
  amount: number;
  received: number;
  status: WithdrawalStatus;
  confirmations?: Confirmations;
  txHash: string | null;
  // Known backend refund reason, shown next to a failed status
  refundReason?: WithdrawalRefundReason;
}

export type WithdrawalFilter = 'all' | 'running' | 'failed';

// Latest broker clawback that hit the available balance
export interface WalletClawback {
  reference: string;
  ticket: string;
  amount: number;
}

// Why the form cannot create a withdrawal right now
export enum WithdrawLockEnum {
  LOAD_FAILED = 'loadFailed',
  NEGATIVE = 'negative',
  NO_WALLET = 'noWallet',
  UNVERIFIED = 'unverified',
  UNLINKED = 'unlinked'
}
export type WithdrawLock =
  | WithdrawLockEnum
  | 'loadFailed'
  | 'negative'
  | 'noWallet'
  | 'unverified'
  | 'unlinked';
export const WithdrawLock = WithdrawLockEnum;

export interface WalletCenterData {
  balances: WalletBalances;
  config: WithdrawConfig;
  // Null until a BEP-20 wallet is ACTIVE (verified by email OTP)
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

export type ChainType = 'EVM';

// Mirrors wallet-svc entity.UserWalletStatus*
export enum PayoutWalletStatusEnum {
  PENDING_OTP = 'PENDING_OTP',
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED'
}
export type PayoutWalletStatus = PayoutWalletStatusEnum | 'PENDING_OTP' | 'ACTIVE' | 'DISABLED';
export const PayoutWalletStatus = PayoutWalletStatusEnum;

export interface PayoutWalletDto {
  id: string;
  userId: string;
  chainType: ChainType;
  address: string;
  status: PayoutWalletStatus;
  isDefault: boolean;
  // True only when status is ACTIVE
  verified: boolean;
  createdAt: string;
  updatedAt?: string;
}

// Mirrors wallet-svc dto.RegisterPayoutWalletRequest
export interface RegisterPayoutWalletPayload {
  tenantId: string;
  tenantUserId: string;
  walletAddress: string;
}

// Mirrors wallet-svc dto.VerifyPayoutWalletOtpRequest
export interface VerifyPayoutWalletOtpPayload {
  tenantId: string;
  tenantUserId: string;
  userWalletId: string;
  otpCode: string;
}

// Mirrors wallet-svc contracts.WithdrawalStatus*
export enum WithdrawalDtoStatusEnum {
  PENDING = 'PENDING',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}
export type WithdrawalDtoStatus =
  | WithdrawalDtoStatusEnum
  | 'PENDING'
  | 'BROADCAST'
  | 'CONFIRMED'
  | 'FAILED'
  | 'NEEDS_REVIEW';
export const WithdrawalDtoStatus = WithdrawalDtoStatusEnum;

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
  status: WithdrawalDtoStatus;
  txHash?: string;
  // Block that reached 15 confirmations; set only once CONFIRMED
  confirmedBlock?: number;
  // Raw backend reason when FAILED (e.g. payout-svc daily limit)
  failureReason?: string;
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
  // One key per withdraw attempt; retries must resend the same key
  idempotencyKey: string;
}

export interface CreateWithdrawalResponseDto {
  id: string;
  status: WithdrawalDtoStatus;
  amount: number;
  fee: number;
  netAmount: number;
  payoutWalletId: string;
  createdAt: string;
}
