/**
 * Wallet Center Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const WITHDRAW_FORM_PRESETS = [25, 50, 75] as const;
export const DEFAULT_WITHDRAW_AMOUNT = 1000;
export const DEFAULT_MIN_WITHDRAW_AMOUNT = 10;
export const DEFAULT_NETWORK_FEE = 0.2;

export const WITHDRAW_CONFIG = {
  minAmount: DEFAULT_MIN_WITHDRAW_AMOUNT,
  networkFee: DEFAULT_NETWORK_FEE
} as const;

export const WALLET_STORAGE_KEYS = {
  LAST_AMOUNT: 'zentrix_last_withdraw_amount',
  LAST_ADDRESS: 'zentrix_last_payout_address'
} as const;
