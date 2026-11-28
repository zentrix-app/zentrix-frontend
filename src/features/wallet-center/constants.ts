/**
 * Wallet Center Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const WITHDRAW_FORM_PRESETS = [25, 50, 75] as const;
export const DEFAULT_WITHDRAW_AMOUNT = 1000;
export const DEFAULT_MIN_WITHDRAW_AMOUNT = 10;
export const DEFAULT_NETWORK_FEE = 0.2;
// Gross cap per request; mirrors wallet-svc WITHDRAWAL_MAX_AMOUNT (vault maxPayoutAmount)
export const MAX_WITHDRAW_AMOUNT = 1000;
// wallet-svc ledger precision; more decimals are rejected
export const WITHDRAW_AMOUNT_DECIMALS = 6;

export const WITHDRAW_CONFIG = {
  minAmount: DEFAULT_MIN_WITHDRAW_AMOUNT,
  maxAmount: MAX_WITHDRAW_AMOUNT,
  networkFee: DEFAULT_NETWORK_FEE
} as const;

export const WALLET_STORAGE_KEYS = {
  LAST_AMOUNT: 'zentrix_last_withdraw_amount',
  LAST_ADDRESS: 'zentrix_last_payout_address'
} as const;

// Business rule (user-spec §6): success after 15 BSC block confirmations
export const REQUIRED_BLOCK_CONFIRMATIONS = 15;

export const DEFAULT_CURRENCY = 'USD';
export const WALLET_DISPLAY_LOCALE = 'vi-VN';

export const WITHDRAW_MESSAGES = {
  WALLET_REQUIRED: 'Vui lòng thiết lập ví nhận tiền trước khi rút',
  CREATE_FAILED: 'Lỗi khi tạo yêu cầu rút tiền',
  SUBMITTING: 'Đang gửi yêu cầu...',
  WALLET_UPDATED: 'Đã cập nhật ví nhận tiền'
} as const;

export const DEFAULT_MASKED_EMAIL = 'u•••r@zentrix.io';
export const FALLBACK_USER_EMAIL = 'user@zentrix.io';
