/**
 * Settings Center Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const SETTINGS_CONSTANTS = {
  OTP_LENGTH: 6,
  OTP_RESEND_COOLDOWN_SECONDS: 60,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 50
} as const;

export const LEDGER_CATEGORY_FILTERS = {
  ALL: 'all',
  INCOME: 'income',
  PAYOUT: 'payout'
} as const;
