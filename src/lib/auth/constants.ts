export const AUTH_COOKIES = {
  ACCESS_TOKEN: 'zentrix_access_token',
  REFRESH_TOKEN: 'zentrix_refresh_token',
  USER_PROFILE: 'zentrix_user_profile'
} as const;

export const AUTH_EXPIRY = {
  ACCESS_TOKEN_MAX_AGE: 15 * 60,
  REFRESH_TOKEN_MAX_AGE: 30 * 24 * 60 * 60
} as const;
