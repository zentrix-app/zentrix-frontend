import { DEFAULT_TENANT_CODE, SSO_CALLBACK_PATH, SSO_STORAGE_KEYS } from './constants';
import { getStoredReferralCode, saveReferralCode } from './referral-storage';
import { ssoService } from './service';
import { SsoError, SsoErrorReason } from './sso-error';

const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

const defaultTenantCode = () => process.env.NEXT_PUBLIC_APP_TENANT || DEFAULT_TENANT_CODE;

/** Blocks javascript:, data: and plain http; http is only for a local broker in development. */
function isSafeAuthorizationUrl(value: string): boolean {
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

/** Asks for the broker's authorization URL and leaves the app for it. */
export async function startSSOLogin(
  customTenantCode?: string,
  referralCode?: string
): Promise<void> {
  const tenantCode = customTenantCode || defaultTenantCode();
  const activeReferral = referralCode || getStoredReferralCode();
  if (activeReferral) saveReferralCode(activeReferral);

  const { authorization_url: authorizationUrl, login_ticket: loginTicket } =
    await ssoService.authorize({
      tenant_code: tenantCode,
      redirect_uri: `${window.location.origin}${SSO_CALLBACK_PATH}`
    });
  if (!isSafeAuthorizationUrl(authorizationUrl)) throw new SsoError(SsoErrorReason.FAILED);

  // Persist ticket for verification on callback
  sessionStorage.setItem(SSO_STORAGE_KEYS.LOGIN_TICKET, loginTicket);
  sessionStorage.setItem(SSO_STORAGE_KEYS.TENANT, tenantCode);

  window.location.href = authorizationUrl;
}

/** Exchanges the broker's code and the stored login ticket for session cookies. */
export async function verifySSOCallback(
  code: string,
  state: string,
  iss?: string | null
): Promise<void> {
  await ssoService.exchangeCode({
    tenant_code: sessionStorage.getItem(SSO_STORAGE_KEYS.TENANT) || defaultTenantCode(),
    code,
    state,
    login_ticket: sessionStorage.getItem(SSO_STORAGE_KEYS.LOGIN_TICKET) || '',
    ...(iss ? { iss } : {})
  });

  // Keep REFERRAL_CODE until LinkAgentForm consumes it via /api/wallet/tree/link
  sessionStorage.removeItem(SSO_STORAGE_KEYS.LOGIN_TICKET);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.STATE);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.TENANT);
}
