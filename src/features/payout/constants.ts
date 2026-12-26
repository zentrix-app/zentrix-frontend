/**
 * Payout Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const PAYOUT_CONSTANTS = {
  REFETCH_INTERVAL_MS: 5000,
  // A queued payout is retried every 5 minutes at the earliest
  QUEUED_REFETCH_INTERVAL_MS: 60_000,
  DEFAULT_CHAIN: 'bsc' as const
} as const;

export const ZERO_EVM_ADDRESS = '0x0000000000000000000000000000000000000000';
export const EVM_ADDRESS_PREFIX = '0x';
export const DEFAULT_PAYOUT_CURRENCY = 'USDT';
