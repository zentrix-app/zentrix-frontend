import { reasonFromStatus, SsoError, SsoErrorReason } from '../sso-error';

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

export function clearStoredReferralCode(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SSO_STORAGE_KEYS.REFERRAL_CODE);
}

const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Blocks javascript:, data: and plain http; http is only for a local broker in development. */
export function isSafeAuthorizationUrl(value: string): boolean {
  try {
    const { protocol, hostname } = new URL(value);
    if (protocol === 'https:') return true;
    return (
      protocol === 'http:' && process.env.NODE_ENV !== 'production' && LOOPBACK_HOSTS.has(hostname)
    );
  } catch {
    return false;
  }
}

async function postSso(path: string, body: Record<string, unknown>): Promise<unknown> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).catch(() => null);
  if (!res) throw new SsoError(SsoErrorReason.UNAVAILABLE);
  if (!res.ok) throw new SsoError(reasonFromStatus(res.status));
  const json = await res.json().catch(() => null);
  return json?.data ?? json;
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

  const data = (await postSso('/api/auth/sso/authorize', {
    tenant_code: tenantCode,
    redirect_uri: redirectUri
  })) as SSOAuthorizeResponse | null;

  if (!data?.authorization_url || !data?.login_ticket) {
    throw new SsoError(SsoErrorReason.UNAVAILABLE);
  }

  if (!isSafeAuthorizationUrl(data.authorization_url)) {
    throw new SsoError(SsoErrorReason.FAILED);
  }

  // Persist ticket for verification on callback
  sessionStorage.setItem(SSO_STORAGE_KEYS.LOGIN_TICKET, data.login_ticket);
  sessionStorage.setItem(SSO_STORAGE_KEYS.TENANT, tenantCode);

  window.location.href = data.authorization_url;
}

/**
 * Exchanges the code and login ticket received from broker SSO for session tokens.
 */
export async function verifySSOCallback(
  code: string,
  state: string,
  iss?: string | null
): Promise<SSOCallbackResponse> {
  const loginTicket = sessionStorage.getItem(SSO_STORAGE_KEYS.LOGIN_TICKET) || '';
  const tenantCode =
    sessionStorage.getItem(SSO_STORAGE_KEYS.TENANT) || process.env.NEXT_PUBLIC_APP_TENANT || 'sim';

  const session = (await postSso('/api/auth/sso/callback', {
    tenant_code: tenantCode,
    code,
    state,
    login_ticket: loginTicket,
    // auth-svc compares it with the broker's issuer (RFC 9207)
    ...(iss ? { iss } : {})
  })) as SSOCallbackResponse;

  // Keep REFERRAL_CODE until LinkAgentForm consumes it via /api/wallet/tree/link
  sessionStorage.removeItem(SSO_STORAGE_KEYS.LOGIN_TICKET);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.STATE);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.TENANT);

  return session;
}
