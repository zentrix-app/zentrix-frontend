export const AUTH_REDIRECT_PARAMS = {
  REDIRECT_URL: 'redirect_url'
} as const;

export const SSO_API_PATH = '/api/auth/sso';
export const SSO_CALLBACK_PATH = '/auth/sso/callback';
export const DEFAULT_TENANT_CODE = 'sim';

export const SSO_STORAGE_KEYS = {
  LOGIN_TICKET: 'zentrix_sso_ticket',
  STATE: 'zentrix_sso_state',
  TENANT: 'zentrix_sso_tenant',
  REDIRECT: 'zentrix_sso_redirect'
} as const;
