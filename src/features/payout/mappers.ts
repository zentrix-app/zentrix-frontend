import { DEFAULT_PAYOUT_CURRENCY, EVM_ADDRESS_PREFIX, ZERO_EVM_ADDRESS } from './constants';
import { PayoutChainType, type HotWalletBalanceDto, type HotWalletBalanceRaw } from './types';

function toEvmAddress(value: unknown): string {
  return typeof value === 'string' && value.startsWith(EVM_ADDRESS_PREFIX)
    ? value
    : ZERO_EVM_ADDRESS;
}

export function toHotWalletBalance(
  dto: HotWalletBalanceRaw,
  now: () => Date = () => new Date()
): HotWalletBalanceDto {
  return {
    chainType: PayoutChainType.EVM,
    address: toEvmAddress(dto.address),
    balance: Number(dto.balance ?? dto.token_usdt ?? 0),
    currency: dto.currency || DEFAULT_PAYOUT_CURRENCY,
    updatedAt: dto.updated_at || now().toISOString()
  };
}
