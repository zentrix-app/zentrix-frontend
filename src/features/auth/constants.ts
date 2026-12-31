export const AUTH_REDIRECT_PARAMS = {
  REDIRECT_URL: 'redirect_url'
} as const;

// Fills the screen on phones, so the main button sits within thumb reach
export const AUTH_FORM_CLASS = 'flex w-full max-w-sm flex-col gap-8 max-sm:flex-1';

export const SSO_API_PATH = '/api/auth/sso';
export const SSO_CALLBACK_PATH = '/auth/sso/callback';
export const DEFAULT_TENANT_CODE = 'sim';

export const SSO_STORAGE_KEYS = {
  LOGIN_TICKET: 'zentrix_sso_ticket',
  STATE: 'zentrix_sso_state',
  TENANT: 'zentrix_sso_tenant',
  REDIRECT: 'zentrix_sso_redirect'
} as const;
