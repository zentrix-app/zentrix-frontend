const CODE_PLACEHOLDER = '{code}';
// Same rule as the backend's tenant codes
const TENANT_CODE = /^[a-z0-9][a-z0-9-]{1,49}$/;

export interface TenantHost {
  code: string;
  origin: string;
}

/**
 * The broker whose own address this request came in on, or null on the shared one. TENANT_APP_ORIGIN
 * (for example "https://{code}-portal.zentrix.cash") decides which addresses count; a new broker needs no
 * change here. Only this Worker answers on them, so a browser cannot be made to send another site's Host.
 */
export function tenantHostOf(headers: Headers): TenantHost | null {
  const [before, after, ...rest] = (process.env.TENANT_APP_ORIGIN ?? '').split(CODE_PLACEHOLDER);
  const host = headers.get('host')?.toLowerCase();
  if (!host || !before || !after || rest.length > 0) return null;

  const origin = `${before.slice(0, before.indexOf('//') + 2)}${host}`;
  if (!origin.startsWith(before) || !origin.endsWith(after)) return null;
  const code = origin.slice(before.length, origin.length - after.length);
  return TENANT_CODE.test(code) ? { code, origin } : null;
}
