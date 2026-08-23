import { TenantConfig } from '@/types/tenant';
import { defaultConfig } from '@/tenants/default/config';
import { binanceConfig } from '@/tenants/binance/config';
import { okxConfig } from '@/tenants/okx/config';

export const TENANTS_MAP: Record<string, TenantConfig> = {
  default: defaultConfig,
  binance: binanceConfig,
  okx: okxConfig
};

export function resolveTenantConfig(tenantId?: string): TenantConfig {
  if (!tenantId) return defaultConfig;
  return TENANTS_MAP[tenantId.toLowerCase()] || defaultConfig;
}

export function getCurrentTenant(): TenantConfig {
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  return resolveTenantConfig(envTenant);
}

export const CURRENT_TENANT: TenantConfig = getCurrentTenant();
