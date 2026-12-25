/**
 * Settings Center Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const LEDGER_PAGE_SIZE = 20;

// Mirrors wallet-svc entity.OtpValidityDuration / OtpMaxFailedAttempts
export const OTP_TTL_SECONDS = 15 * 60;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LENGTH = 6;
export const OTP_TICK_MS = 1000;
export const MS_PER_SECOND = 1000;
export const OTP_RESEND_AFTER_SECONDS = 60;
