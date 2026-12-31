import type { PayoutQueueReason } from '@/features/payout/types';

export interface WalletBalances {
  available: number;
  // Commission the broker has not paid for yet
  held: number;
  processing: number;
  withdrawn: number;
}

export interface WithdrawConfig {
  minAmount: number;
  // Optional gross per-request limit (undefined = uncapped, bounded by available balance)
  maxAmount?: number;
  // Withdrawals in 24 hours above this total wait for an admin (undefined = no manual approval)
  approvalThreshold?: number;
  // What is left of that total for this user (undefined = the backend did not say)
  autoApproveRemaining?: number;
  networkFee: number;
  // Blocks a payout needs before it succeeds (undefined = the backend did not say)
  requiredConfirmations?: number;
}

// Whether the backend's limits have arrived; without them nothing can be withdrawn
export enum LimitsState {
  READY = 'ready',
  LOADING = 'loading',
  FAILED = 'failed'
}

export interface PayoutWallet {
  id?: string;
  address: string;
  verified: boolean;
  // Set while a newly added address cannot receive withdrawals yet
  usableAt?: string;
}

export enum WithdrawalStepKey {
  CREATED = 'created',
  // Only for withdrawals an admin has to approve
  APPROVAL = 'approval',
  BROADCAST = 'broadcast',
  CONFIRMING = 'confirming',
  COMPLETED = 'completed',
  // Replaces the steps that no longer happen
  REFUND = 'refund'
}

export enum WithdrawalStepState {
  DONE = 'done',
  ACTIVE = 'active',
  PENDING = 'pending',
  FAILED = 'failed'
}

export enum WithdrawalOutcome {
  COMPLETED = 'completed',
  // The payout failed; the money is not back in the available balance yet
  REFUNDING = 'refunding',
  REFUNDED = 'refunded',
  CANCELED = 'canceled'
}

export interface WithdrawalStep {
  key: WithdrawalStepKey;
  state: WithdrawalStepState;
  // Display time (dd/MM HH:mm) when the step finished
  time?: string;
  txHash?: string;
}

export interface Confirmations {
  done: number;
  required: number;
}

export interface WithdrawalQueue {
  reason?: PayoutQueueReason;
  nextAttemptAt?: string;
}

export interface RunningWithdrawal {
  id: string;
  code: string;
  amount: number;
  received: number;
  // Backend exposes no live block count, so this stays undefined until it does
  confirmations?: Confirmations;
  underReview: boolean;
  awaitingApproval: boolean;
  // Set while the payout waits its turn, before anything is signed
  queue?: WithdrawalQueue;
  // Set once it no longer runs
  outcome?: WithdrawalOutcome;
  refundReason?: WithdrawalRefundReason;
  refundNote?: string;
  steps: WithdrawalStep[];
}

export enum WithdrawalStatus {
  PENDING_APPROVAL = 'pendingApproval',
  QUEUED = 'queued',
  CONFIRMING = 'confirming',
  UNDER_REVIEW = 'underReview',
  SUCCESS = 'success',
  REFUNDING = 'refunding',
  FAILED_REFUNDED = 'failedRefunded',
  FAILED_BEFORE_SEND = 'failedBeforeSend',
  CANCELED = 'canceled'
}

export enum WithdrawalRefundReason {
  DAILY_LIMIT = 'dailyLimit',
  QUEUE_TIMEOUT = 'queueTimeout',
  ADDRESS_REFUSED = 'addressRefused',
  ABOVE_MAX = 'aboveMax',
  CHAIN_FAILED = 'chainFailed',
  SYSTEM = 'system'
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
  // Known backend refund reason, shown next to a failed status
  refundReason?: WithdrawalRefundReason;
  // Reason an admin typed, shown as it is
  refundNote?: string;
  // Created by the auto-withdraw worker, not by the user
  isAuto?: boolean;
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
  LOAD_FAILED = 'loadFailed',
  FROZEN = 'frozen',
  NEGATIVE = 'negative',
  NO_WALLET = 'noWallet',
  UNVERIFIED = 'unverified',
  COOLING_DOWN = 'coolingDown',
  KYC_REQUIRED = 'kycRequired',
  KYC_PENDING = 'kycPending',
  UNLINKED = 'unlinked'
}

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

// Mirrors wallet-svc entity.WalletStatus*
export enum WalletAccountStatus {
  ACTIVE = 'ACTIVE',
  FROZEN = 'FROZEN'
}

export interface WalletBalanceDto {
  tenantId: string;
  userId: string;
  currency: string;
  availableBalance: number;
  heldBalance: number;
  pendingBalance: number;
  totalWithdrawn: number;
  status?: WalletAccountStatus;
  updatedAt?: string;
}

export enum ChainType {
  EVM = 'EVM'
}

// Mirrors wallet-svc entity.UserWalletStatus*
export enum PayoutWalletStatus {
  PENDING_OTP = 'PENDING_OTP',
  ACTIVE = 'ACTIVE',
  DISABLED = 'DISABLED'
}

export interface PayoutWalletDto {
  id: string;
  userId: string;
  chainType: ChainType;
  address: string;
  status: PayoutWalletStatus;
  isDefault: boolean;
  // True only when status is ACTIVE
  verified: boolean;
  // Withdrawals to the address are refused before this time
  usableAt?: string;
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
export enum WithdrawalDtoStatus {
  REQUESTED = 'REQUESTED',
  // Held for an admin's approval; payout-svc does not know it yet
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  PENDING = 'PENDING',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}

export enum WithdrawalSource {
  MANUAL = 'MANUAL',
  AUTO = 'AUTO'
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
  // Block that reached 15 confirmations; set only once CONFIRMED
  confirmedBlock?: number;
  // Raw backend reason when FAILED (e.g. payout-svc daily limit)
  failureReason?: string;
  source?: WithdrawalSource;
  // From payout-svc while the payout is queued
  queue?: WithdrawalQueue;
  // payout-svc reported the failure, wallet-svc has not returned the money yet
  refundPending?: boolean;
  approvedAt?: string;
  broadcastAt?: string;
  // When it was paid or refunded
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateWithdrawalPayload {
  tenantId: string;
  tenantUserId: string;
  amount: number;
  userWalletId?: string;
  payoutWalletId?: string;
  walletAddress?: string;
  // One key per withdraw attempt; retries must resend the same key
  idempotencyKey: string;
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

export interface AutoWithdrawConfig {
  enabled: boolean;
  // Minimum available balance (USDT) that triggers sweeping the entire balance to the payout wallet
  threshold?: number;
  payoutWalletId?: string;
  updatedAt?: string;
  // False while the platform has auto-withdraw switched off
  available: boolean;
  // Raw backend reason of the latest refused attempt
  lastError?: string;
}

export interface UpdateAutoWithdrawPayload {
  tenantId: string;
  tenantUserId: string;
  enabled: boolean;
  threshold: number;
  payoutWalletId?: string;
}
