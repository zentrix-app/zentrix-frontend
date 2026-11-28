import { TenantConfig } from '@/types/tenant';
import {
  DEFAULT_TENANT_CONFIG,
  TENANT_REGISTRY,
  getExchangeMeta,
  TenantId
} from './tenants.config';
import {
  mergeAuth,
  resolveBrand,
  resolveExchange,
  resolveRawTenantId,
  resolveTenantIdentity,
  resolveTheme
} from './tenants/resolve-sections';

export { DEFAULT_TENANT_CONFIG, TENANT_REGISTRY, getExchangeMeta, TenantId };

/**
 * Dynamically resolves tenant and exchange branding from the centralized registry
 * or dynamic environment variables.
 */
export function resolveTenantConfig(override?: string | Partial<TenantConfig>): TenantConfig {
  const normalizedId = resolveRawTenantId(override);
  const registered = TENANT_REGISTRY.get(normalizedId) || DEFAULT_TENANT_CONFIG;
  const custom: Partial<TenantConfig> =
    typeof override === 'object' && override !== null ? override : {};

  const exchange = resolveExchange(normalizedId, registered, custom);

  return {
    id: resolveTenantIdentity(normalizedId, registered),
    brand: resolveBrand(registered, custom, exchange.name),
    exchange,
    auth: mergeAuth(registered, custom),
    theme: resolveTheme(registered, custom)
  };
}

export function getCurrentTenant(override?: string | Partial<TenantConfig>): TenantConfig {
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  return resolveTenantConfig(override ?? envTenant);
}

export const CURRENT_TENANT: TenantConfig = getCurrentTenant();
