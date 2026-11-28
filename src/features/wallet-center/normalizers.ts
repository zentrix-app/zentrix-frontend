import {
  ACTIVE_WALLET_STATUS,
  CREATED_WALLET_FALLBACK_ID,
  DEFAULT_CURRENCY,
  DEFAULT_NETWORK_FEE,
  VERIFIED_WALLET_STATUSES
} from './constants';
import type { BalanceWire, CreateWithdrawalWire, PayoutWalletWire, WithdrawalWire } from './schema';
import {
  ChainType,
  type CreatePayoutWalletPayload,
  type CreateWithdrawalResponseDto,
  type PayoutWalletDto,
  type WalletBalanceDto,
  type WithdrawalRecordDto
} from './types';

interface Scope {
  tenantId: string;
  tenantUserId: string;
}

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
    totalWithdrawn: Number(wire.total_withdrawn ?? wire.totalWithdrawn ?? 0),
    updatedAt: wire.updated_at || wire.updatedAt || nowIso
  };
}

export function emptyBalance({ tenantId, tenantUserId }: Scope, nowIso: string): WalletBalanceDto {
  return {
    tenantId,
    userId: tenantUserId,
    currency: DEFAULT_CURRENCY,
    availableBalance: 0,
    pendingBalance: 0,
    totalWithdrawn: 0,
    updatedAt: nowIso
  };
}

export function normalizePayoutWallet(
  wire: PayoutWalletWire,
  tenantUserId: string
): PayoutWalletDto {
  return {
    id: wire.id ?? '',
    userId: wire.tenant_user_id || wire.userId || tenantUserId,
    chainType: ChainType.EVM,
    address: wire.wallet_address || wire.address || '',
    isDefault: Boolean(wire.is_default ?? wire.isDefault),
    verified: VERIFIED_WALLET_STATUSES.has(wire.status ?? ''),
    createdAt: wire.created_at || wire.createdAt || ''
  };
}

export function normalizeCreatedPayoutWallet(
  wire: PayoutWalletWire,
  payload: CreatePayoutWalletPayload,
  nowIso: string
): PayoutWalletDto {
  return {
    id: wire.id || CREATED_WALLET_FALLBACK_ID,
    userId: wire.tenant_user_id || wire.userId || '',
    chainType: wire.chainType ?? ChainType.EVM,
    address: wire.address || wire.wallet_address || payload.address,
    isDefault: Boolean(wire.is_default ?? wire.isDefault ?? payload.isDefault),
    verified: wire.status === ACTIVE_WALLET_STATUS || Boolean(wire.verified),
    createdAt: wire.created_at || wire.createdAt || nowIso
  };
}

export function normalizeWithdrawal(
  wire: WithdrawalWire,
  { tenantId, tenantUserId }: Scope
): WithdrawalRecordDto {
  const amount = Number(wire.amount || 0);
  return {
    id: wire.id ?? '',
    tenantId: wire.tenant_id || wire.tenantId || tenantId,
    userId: wire.tenant_user_id || wire.userId || tenantUserId,
    payoutWalletId: wire.user_wallet_id || wire.payoutWalletId || '',
    payoutAddress: wire.wallet_address || wire.payoutAddress || undefined,
    amount,
    fee: Number(wire.fee || DEFAULT_NETWORK_FEE),
    netAmount: Number(wire.receive_amount ?? wire.netAmount ?? amount - DEFAULT_NETWORK_FEE),
    currency: wire.currency || DEFAULT_CURRENCY,
    status: wire.status ?? undefined,
    txHash: wire.tx_hash || wire.txHash || undefined,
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
