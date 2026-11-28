export const AUTH_COOKIES = {
  ACCESS_TOKEN: 'zentrix_access_token',
  REFRESH_TOKEN: 'zentrix_refresh_token',
  USER_PROFILE: 'zentrix_user_profile'
} as const;

export const AUTH_EXPIRY = {
  ACCESS_TOKEN_MAX_AGE: 15 * 60,
  REFRESH_TOKEN_MAX_AGE: 30 * 24 * 60 * 60
} as const;

// Admin 2FA: auth-svc /auth/admin/login expects a 6-digit TOTP code.
export const TOTP_CODE_LENGTH = 6;
export const TOTP_CODE_PATTERN = /^\d{6}$/;

// Error codes the BFF returns for POST /api/auth/login
export enum LoginErrorCode {
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
  INVALID_INPUT = 'INVALID_INPUT',
  LOGIN_FAILED = 'AUTH_FAILED'
}

// GET /api/auth/me?refresh=referral reloads the link status from wallet-svc
export const PROFILE_REFRESH = {
  PARAM: 'refresh',
  REFERRAL: 'referral'
} as const;
