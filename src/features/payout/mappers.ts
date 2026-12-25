import { DEFAULT_PAYOUT_CURRENCY, EVM_ADDRESS_PREFIX, ZERO_EVM_ADDRESS } from './constants';
import {
  PayoutChainType,
  PayoutStatus,
  type HotWalletBalanceDto,
  type HotWalletBalanceRaw,
  type PayoutDetailDto,
  type PayoutDetailWire
} from './types';

function toEvmAddress(value: unknown): string {
  return typeof value === 'string' && value.startsWith(EVM_ADDRESS_PREFIX)
    ? value
    : ZERO_EVM_ADDRESS;
}

function toOptionalNumber(value: string | number | null | undefined): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export function toPayoutDetail(wire: PayoutDetailWire): PayoutDetailDto {
  const confirmedBlock = toOptionalNumber(wire.confirmed_block ?? wire.confirmedBlock);
  const queued = wire.status === PayoutStatus.QUEUED;
  return {
    withdrawalId: wire.withdrawal_id || wire.withdrawalId || '',
    tenantId: wire.tenant_id || wire.tenantId || undefined,
    tenantUserId: wire.tenant_user_id || wire.tenantUserId || undefined,
    toAddress: wire.to_address || wire.toAddress || ZERO_EVM_ADDRESS,
    receiveAmount: Number(wire.receive_amount ?? wire.receiveAmount ?? 0),
    currency: wire.currency || DEFAULT_PAYOUT_CURRENCY,
    txHash: wire.tx_hash || wire.txHash || undefined,
    status: wire.status,
    broadcastAt: wire.broadcast_at || wire.broadcastAt || undefined,
    confirmedAt: wire.confirmed_at || wire.confirmedAt || undefined,
    confirmedBlock,
    errorReason: wire.failure_reason || wire.errorReason || undefined,
    updatedAt: wire.updated_at || wire.updatedAt || undefined,
    ...(queued && {
      queueReason: wire.queue_reason ?? undefined,
      nextAttemptAt: wire.next_attempt_at || undefined
    })
  };
}

export function toHotWalletBalance(
  dto: HotWalletBalanceRaw,
  now: () => Date = () => new Date()
): HotWalletBalanceDto {
  const nativeGasBnb = toOptionalNumber(dto.native_gas_bnb);
  const trackedCount = toOptionalNumber(dto.tracked_count);
  return {
    chainType: PayoutChainType.EVM,
    ...(dto.network ? { network: dto.network } : {}),
    address: toEvmAddress(dto.address),
    balance: Number(dto.balance ?? dto.token_usdt ?? 0),
    ...(nativeGasBnb !== undefined ? { nativeGasBnb } : {}),
    ...(trackedCount !== undefined ? { trackedCount } : {}),
    currency: dto.currency || DEFAULT_PAYOUT_CURRENCY,
    updatedAt: dto.updated_at || now().toISOString()
  };
}
