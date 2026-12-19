/**
 * Settings Center Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const SETTINGS_CONSTANTS = {
  OTP_RESEND_COOLDOWN_SECONDS: 60,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 50
} as const;

export const ACTIVE_WALLET_STATUS = 'ACTIVE';
export const PENDING_WALLET_STATUSES: ReadonlySet<string> = new Set(['PENDING_OTP', 'PENDING']);
// Mirrors wallet-svc entity.OtpValidityDuration / OtpMaxFailedAttempts
export const OTP_TTL_SECONDS = 15 * 60;
export const OTP_MAX_ATTEMPTS = 5;
export const PAYOUT_WALLET_LOAD_ERROR = 'Failed to load payout wallet';
export const SETTINGS_QUERY_ROOT = 'settings-center';
export const OTP_LENGTH = 6;
export const OTP_TICK_MS = 1000;
export const MS_PER_SECOND = 1000;
export const OTP_RESEND_AFTER_SECONDS = 60;
