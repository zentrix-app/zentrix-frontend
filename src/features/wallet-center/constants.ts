/**
 * Wallet Center Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const WITHDRAW_FORM_PRESETS = [25, 50, 75] as const;
export const DEFAULT_MIN_WITHDRAW_AMOUNT = 10;
export const DEFAULT_NETWORK_FEE = 0.2;
export const DEFAULT_AUTO_WITHDRAW_THRESHOLD = 100;
// wallet-svc ledger precision; more decimals are rejected
export const WITHDRAW_AMOUNT_DECIMALS = 6;

export const WITHDRAW_CONFIG = {
  minAmount: DEFAULT_MIN_WITHDRAW_AMOUNT,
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
  SUBMITTING: 'Đang gửi yêu cầu...'
} as const;

// Each one is a request every few seconds, and the gateway limits requests per minute
export const MAX_POLLED_PAYOUTS = 5;

// Shown when a real value (e.g. the signed-in email) is not known
export const UNKNOWN_VALUE = '—';

export const WITHDRAW_AMOUNT_ID = 'withdraw-amount';

// Notification links point at these sections
export const LEDGER_ID = 'ledger';
export const PAYOUT_WALLETS_ID = 'payout-wallets';

export const LEDGER_PAGE_SIZE = 20;

// Mirrors wallet-svc entity.OtpValidityDuration / OtpMaxFailedAttempts
export const OTP_TTL_SECONDS = 15 * 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LENGTH = 6;
export const OTP_TICK_MS = 1000;
export const MS_PER_SECOND = 1000;
export const OTP_RESEND_AFTER_SECONDS = 60;
