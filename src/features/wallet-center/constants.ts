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

export const DEFAULT_TENANT_USER_ID = '10000000-0000-0000-0000-000000000001';
export const DEFAULT_CURRENCY = 'USD';
export const CREATED_WALLET_FALLBACK_ID = 'pw-created';
export const DEFAULT_WALLET_ID = 'wallet-default';
export const IDEMPOTENCY_KEY_PREFIX = 'wd';
export const IDEMPOTENCY_SUFFIX_LENGTH = 5;
export const RADIX_BASE36 = 36;

export const WALLET_DISPLAY_LOCALE = 'vi-VN';

export const VERIFIED_WALLET_STATUSES: ReadonlySet<string> = new Set(['ACTIVE', 'verified']);
export const ACTIVE_WALLET_STATUS = 'ACTIVE';

export const CONFIRMATIONS_REQUIRED = 15;
export const CONFIRMATIONS_AFTER_BROADCAST = 6;
export const CONFIRMATIONS_BEFORE_BROADCAST = 1;

export const WITHDRAW_MESSAGES = {
  WALLET_REQUIRED: 'Vui lòng thiết lập ví nhận tiền trước khi rút',
  CREATE_FAILED: 'Lỗi khi tạo yêu cầu rút tiền',
  SUBMITTING: 'Đang gửi yêu cầu...',
  WALLET_UPDATED: 'Đã cập nhật ví nhận tiền'
} as const;

export const DEFAULT_MASKED_EMAIL = 'u•••r@zentrix.io';
export const FALLBACK_USER_EMAIL = 'user@zentrix.io';
