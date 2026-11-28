export const SSO_STORAGE_KEYS = {
  LOGIN_TICKET: 'zentrix_sso_ticket',
  STATE: 'zentrix_sso_state',
  TENANT: 'zentrix_sso_tenant',
  REFERRAL_CODE: 'zentrix_sso_referral_code'
} as const;

export interface SSOAuthorizeResponse {
  authorization_url: string;
  login_ticket: string;
}

export interface SSOCallbackResponse {
  user: {
    id: string;
    email: string;
    name: string;
    tier: string;
    status: string;
    tenantId?: string;
    tenantUserId?: string;
  };
}

export function saveReferralCode(code: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = code.trim().toUpperCase();
  if (cleaned) {
    sessionStorage.setItem(SSO_STORAGE_KEYS.REFERRAL_CODE, cleaned);
  }
}

export function getStoredReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(SSO_STORAGE_KEYS.REFERRAL_CODE) || null;
}

/**
 * Initiates the Broker SSO flow by requesting authorization URL and redirecting.
 */
export async function startSSOLogin(
  customTenantCode?: string,
  referralCode?: string
): Promise<void> {
  const tenantCode = customTenantCode || process.env.NEXT_PUBLIC_APP_TENANT || 'sim';
  const redirectUri = `${window.location.origin}/auth/sso/callback`;
  const activeReferral = referralCode || getStoredReferralCode();
  if (activeReferral) {
    saveReferralCode(activeReferral);
  }

  const res = await fetch('/api/auth/sso/authorize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tenant_code: tenantCode,
      redirect_uri: redirectUri,
      referral_code: activeReferral || undefined
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Failed to initiate broker sign-in');
  }

  const json = await res.json();
  const data: SSOAuthorizeResponse = json?.data ?? json;

  if (!data?.authorization_url || !data?.login_ticket) {
    throw new Error('Invalid broker authorization response');
  }

  // Persist ticket for verification on callback
  sessionStorage.setItem(SSO_STORAGE_KEYS.LOGIN_TICKET, data.login_ticket);
  sessionStorage.setItem(SSO_STORAGE_KEYS.TENANT, tenantCode);

  window.location.href = data.authorization_url;
}

/**
 * Exchanges the code and login ticket received from broker SSO for session tokens.
 */
export async function verifySSOCallback(code: string, state: string): Promise<SSOCallbackResponse> {
  const loginTicket = sessionStorage.getItem(SSO_STORAGE_KEYS.LOGIN_TICKET) || '';
  const tenantCode =
    sessionStorage.getItem(SSO_STORAGE_KEYS.TENANT) || process.env.NEXT_PUBLIC_APP_TENANT || 'sim';
  const referralCode = getStoredReferralCode() || undefined;

  const res = await fetch('/api/auth/sso/callback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tenant_code: tenantCode,
      code,
      state,
      login_ticket: loginTicket,
      referral_code: referralCode
    })
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || 'Failed to verify broker authentication');
  }

  // Clean up session storage after successful exchange
  sessionStorage.removeItem(SSO_STORAGE_KEYS.LOGIN_TICKET);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.STATE);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.TENANT);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.REFERRAL_CODE);

  const json = await res.json();
  return json?.data ?? json;
}
