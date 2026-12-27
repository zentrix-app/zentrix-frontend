import { DEFAULT_AUTO_WITHDRAW_THRESHOLD, DEFAULT_CURRENCY } from './constants';
import type {
  AutoWithdrawWire,
  BalanceWire,
  CreateWithdrawalWire,
  PayoutWalletWire,
  WithdrawalLimitsWire,
  WithdrawalWire
} from './schema';
import {
  ChainType,
  PayoutWalletStatus,
  type AutoWithdrawConfig,
  type CreateWithdrawalResponseDto,
  type PayoutWalletDto,
  type WalletBalanceDto,
  type WithdrawalRecordDto,
  type WithdrawConfig
} from './types';

interface Scope {
  tenantId: string;
  tenantUserId: string;
}

const optionalNumber = (value: string | number | null | undefined): number | undefined =>
  value === null || value === undefined ? undefined : Number(value);

/** Wire (snake_case or camelCase) to normalized DTO. Pure apart from the `nowIso` clock input. */
export function normalizeBalance(
  wire: BalanceWire,
  { tenantId, tenantUserId }: Scope,
  nowIso: string
): WalletBalanceDto {
  return {
    tenantId: wire.tenant_id || wire.tenantId || tenantId,
    userId: wire.tenant_user_id || wire.userId || tenantUserId,
    currency: wire.currency || DEFAULT_CURRENCY,
    availableBalance: Number(wire.available_balance ?? wire.availableBalance ?? 0),
    pendingBalance: Number(wire.pending_balance ?? wire.pendingBalance ?? 0),
    heldBalance: Number(wire.held_balance ?? 0),
    totalWithdrawn: Number(wire.total_withdrawn ?? wire.totalWithdrawn ?? 0),
    status: wire.status ?? undefined,
    updatedAt: wire.updated_at || wire.updatedAt || nowIso
  };
}

// Only ACTIVE (email OTP verified) wallets count as verified; unknown status stays PENDING_OTP
export function normalizePayoutWallet(
  wire: PayoutWalletWire,
  tenantUserId: string
): PayoutWalletDto {
  const status = wire.status ?? PayoutWalletStatus.PENDING_OTP;
  return {
    id: wire.id ?? '',
    userId: wire.tenant_user_id || wire.userId || tenantUserId,
    chainType: wire.chainType ?? ChainType.EVM,
    address: wire.wallet_address || wire.address || '',
    status,
    isDefault: Boolean(wire.is_default ?? wire.isDefault),
    verified: status === PayoutWalletStatus.ACTIVE,
    usableAt: wire.usable_at || undefined,
    createdAt: wire.created_at || wire.createdAt || '',
    updatedAt: wire.updated_at || wire.updatedAt || undefined
  };
}

// Fee and receive amount come from the record; nothing is assumed when they are missing
export function normalizeWithdrawal(
  wire: WithdrawalWire,
  { tenantId, tenantUserId }: Scope
): WithdrawalRecordDto {
  const amount = Number(wire.amount ?? 0);
  const fee = Number(wire.fee ?? 0);
  return {
    id: wire.id ?? '',
    tenantId: wire.tenant_id || wire.tenantId || tenantId,
    userId: wire.tenant_user_id || wire.userId || tenantUserId,
    payoutWalletId: wire.user_wallet_id || wire.payoutWalletId || '',
    payoutAddress: wire.wallet_address || wire.payoutAddress || undefined,
    amount,
    fee,
    netAmount: Number(wire.receive_amount ?? wire.netAmount ?? amount - fee),
    currency: wire.currency || DEFAULT_CURRENCY,
    status: wire.status ?? undefined,
    txHash: wire.tx_hash || wire.txHash || undefined,
    confirmedBlock: optionalNumber(wire.confirmed_block ?? wire.confirmedBlock),
    failureReason: wire.failure_reason || wire.failureReason || undefined,
    source: wire.source ?? undefined,
    approvedAt: wire.approved_at || undefined,
    broadcastAt: wire.broadcast_at || undefined,
    completedAt: wire.completed_at || undefined,
    createdAt: wire.requested_at || wire.created_at || wire.createdAt || '',
    updatedAt: wire.updated_at || wire.updatedAt || undefined
  };
}

export function normalizeCreatedWithdrawal(
  wire: CreateWithdrawalWire,
  fallbackWalletId: string | undefined,
  nowIso: string
): CreateWithdrawalResponseDto {
  return {
    id: wire.id,
    status: wire.status ?? undefined,
    amount: Number(wire.amount),
    fee: Number(wire.fee),
    netAmount: Number(wire.receive_amount ?? wire.netAmount),
    payoutWalletId: wire.user_wallet_id || fallbackWalletId || '',
    createdAt: wire.requested_at || wire.created_at || nowIso
  };
}

export function normalizeWithdrawalLimits(wire: WithdrawalLimitsWire): WithdrawConfig {
  // A 0 threshold or an explicit null switches manual approval off
  const approvalOn = wire.approval_threshold > 0 && wire.auto_approve_remaining !== null;
  return {
    minAmount: wire.min_amount,
    maxAmount: wire.max_amount,
    approvalThreshold: approvalOn ? wire.approval_threshold : undefined,
    autoApproveRemaining: approvalOn ? (wire.auto_approve_remaining ?? undefined) : undefined,
    networkFee: wire.fee
  };
}

export function normalizeAutoWithdrawConfig(wire: AutoWithdrawWire): AutoWithdrawConfig {
  const rawThreshold = Number(wire.threshold ?? wire.min_threshold ?? wire.minThreshold);
  return {
    enabled: Boolean(wire.enabled ?? wire.is_enabled ?? false),
    threshold:
      Number.isFinite(rawThreshold) && rawThreshold > 0
        ? rawThreshold
        : DEFAULT_AUTO_WITHDRAW_THRESHOLD,
    payoutWalletId: wire.user_wallet_id || wire.payoutWalletId || undefined,
    updatedAt: wire.updated_at || wire.updatedAt || undefined,
    available: wire.available ?? true,
    lastError: wire.last_error || undefined
  };
}
