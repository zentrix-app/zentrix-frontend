import { TenantConfig } from '@/types/tenant';
import {
  DEFAULT_TENANT_CONFIG,
  TENANT_REGISTRY,
  getExchangeMeta,
  TenantId
} from './tenants.config';

export { DEFAULT_TENANT_CONFIG, TENANT_REGISTRY, getExchangeMeta, TenantId };

/**
 * Dynamically resolves tenant and exchange branding from the centralized registry
 * or dynamic environment variables.
 */
export function resolveTenantConfig(override?: string | Partial<TenantConfig>): TenantConfig {
  const explicitId = typeof override === 'string' ? override : override?.id;
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  const rawId = explicitId || envTenant || TenantId.DEFAULT;
  const normalizedId = rawId.toLowerCase().trim();

  // 1. Try to find pre-configured tenant in registry (O(1) Map lookup)
  const registeredTenant = TENANT_REGISTRY.get(normalizedId) || DEFAULT_TENANT_CONFIG;

  const customObj: Partial<TenantConfig> =
    typeof override === 'object' && override !== null ? override : {};

  // Formatted exchange metadata from registry or dynamic fallback
  const exchangeMeta = getExchangeMeta(customObj.exchange?.id || normalizedId);

  const exchangeId =
    customObj.exchange?.id ||
    process.env.NEXT_PUBLIC_EXCHANGE_ID ||
    (normalizedId !== TenantId.DEFAULT && normalizedId !== TenantId.ZENTRIX
      ? normalizedId
      : registeredTenant.exchange.id);

  const exchangeName =
    customObj.exchange?.name ||
    process.env.NEXT_PUBLIC_EXCHANGE_NAME ||
    registeredTenant.exchange.name ||
    exchangeMeta.name;

  const brandName =
    customObj.brand?.name ||
    process.env.NEXT_PUBLIC_APP_NAME ||
    process.env.NEXT_PUBLIC_BRAND_NAME ||
    registeredTenant.brand.name;

  const tagline =
    customObj.brand?.tagline ||
    process.env.NEXT_PUBLIC_APP_TAGLINE ||
    registeredTenant.brand.tagline ||
    `Crypto Rebate & Affiliate Network on ${exchangeName}`;

  const logoLight =
    customObj.brand?.logo?.light ||
    process.env.NEXT_PUBLIC_APP_LOGO ||
    registeredTenant.brand.logo.light;
  const logoDark =
    customObj.brand?.logo?.dark ||
    process.env.NEXT_PUBLIC_APP_LOGO ||
    registeredTenant.brand.logo.dark;
  const logoAlt = customObj.brand?.logo?.alt || `${brandName} Logo`;

  const primaryColor =
    customObj.theme?.primaryColor ||
    process.env.NEXT_PUBLIC_PRIMARY_COLOR ||
    registeredTenant.theme?.primaryColor;

  const primaryForeground =
    customObj.theme?.primaryForeground ||
    process.env.NEXT_PUBLIC_PRIMARY_FOREGROUND ||
    registeredTenant.theme?.primaryForeground;

  const isDefault = normalizedId === 'default' || normalizedId === 'zentrix';

  return {
    id: isDefault
      ? 'default'
      : registeredTenant.id !== TenantId.DEFAULT
        ? registeredTenant.id
        : normalizedId,
    brand: {
      ...registeredTenant.brand,
      ...customObj.brand,
      name: brandName,
      tagline,
      logo: {
        ...registeredTenant.brand.logo,
        ...customObj.brand?.logo,
        light: logoLight,
        dark: logoDark,
        alt: logoAlt
      },
      meta: {
        ...registeredTenant.brand.meta,
        ...customObj.brand?.meta,
        title: brandName,
        description: `${exchangeName} Rebate & Commission System`
      }
    },
    exchange: {
      ...registeredTenant.exchange,
      ...customObj.exchange,
      id: exchangeId,
      name: exchangeName,
      chartColor: registeredTenant.exchange.chartColor || exchangeMeta.chartColor
    },
    auth: {
      ...registeredTenant.auth,
      ...customObj.auth
    },
    theme: {
      primaryColor,
      primaryForeground
    }
  };
}

export function getCurrentTenant(override?: string | Partial<TenantConfig>): TenantConfig {
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  return resolveTenantConfig(override ?? envTenant);
}

export const CURRENT_TENANT: TenantConfig = getCurrentTenant();
