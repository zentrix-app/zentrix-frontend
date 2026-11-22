/**
 * Auth Feature Constants
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export const AUTH_REDIRECT_PARAMS = {
  REDIRECT_URL: 'redirect_url',
  REF: 'ref',
  REFERRAL: 'referral'
} as const;

export const AUTH_LIMITS = {
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 64,
  MAX_EMAIL_LENGTH: 255
} as const;
