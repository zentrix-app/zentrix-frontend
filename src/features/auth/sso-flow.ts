import { sanitizeRedirectUrl } from '@/lib/auth/redirect';
import { DEFAULT_TENANT_CODE, SSO_CALLBACK_PATH, SSO_STORAGE_KEYS } from './constants';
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

/**
 * Asks for the broker's authorization URL and leaves the app for it. `returnTo` opens after the
 * sign-in; a retry leaves it out to keep the page that was first asked for.
 */
export async function startSSOLogin(returnTo?: string): Promise<void> {
  const tenantCode = defaultTenantCode();
  const { authorization_url: authorizationUrl, login_ticket: loginTicket } =
    await ssoService.authorize({
      tenant_code: tenantCode,
      redirect_uri: `${window.location.origin}${SSO_CALLBACK_PATH}`
    });
  if (!isSafeAuthorizationUrl(authorizationUrl)) throw new SsoError(SsoErrorReason.FAILED);

  // Persist ticket for verification on callback
  sessionStorage.setItem(SSO_STORAGE_KEYS.LOGIN_TICKET, loginTicket);
  sessionStorage.setItem(SSO_STORAGE_KEYS.TENANT, tenantCode);
  if (returnTo) sessionStorage.setItem(SSO_STORAGE_KEYS.REDIRECT, returnTo);

  window.location.href = authorizationUrl;
}

/** Exchanges the broker's code and the stored login ticket for session cookies; returns the path to open. */
export async function verifySSOCallback(
  code: string,
  state: string,
  iss?: string | null
): Promise<string> {
  await ssoService.exchangeCode({
    tenant_code: sessionStorage.getItem(SSO_STORAGE_KEYS.TENANT) || defaultTenantCode(),
    code,
    state,
    login_ticket: sessionStorage.getItem(SSO_STORAGE_KEYS.LOGIN_TICKET) || '',
    ...(iss ? { iss } : {})
  });

  const returnTo = sanitizeRedirectUrl(sessionStorage.getItem(SSO_STORAGE_KEYS.REDIRECT));
  sessionStorage.removeItem(SSO_STORAGE_KEYS.LOGIN_TICKET);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.STATE);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.TENANT);
  sessionStorage.removeItem(SSO_STORAGE_KEYS.REDIRECT);
  return returnTo;
}
