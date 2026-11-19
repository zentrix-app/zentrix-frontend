import { TenantConfig } from '@/types/tenant';
import { themeConfig } from './theme.config';

/**
 * Default Zentrix platform configuration.
 * When unassigned to a specific exchange/partner, the system defaults 100% to Zentrix.
 */
export const DEFAULT_TENANT_CONFIG: TenantConfig = {
  id: 'default',
  brand: {
    name: 'Zentrix Admin',
    tagline: 'Next-Gen Crypto Rebate Platform',
    logo: {
      light: '/assets/logo.svg',
      dark: '/assets/logo.svg',
      alt: 'Zentrix Logo',
      width: 120,
      height: 32
    },
    favicon: '/assets/icon.png',
    meta: {
      title: 'Zentrix Admin Portal',
      description: 'Zentrix Crypto Broker and Rebate Management System'
    }
  },
  exchange: {
    id: 'zentrix',
    name: 'Zentrix',
    defaultCurrency: 'USDT',
    authRequirement: 'uid_only'
  },
  auth: {
    provider: 'native'
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

/**
 * Dynamically resolves tenant and exchange branding from a single dynamic source.
 * Supports environment variables, string exchange IDs, or runtime config overrides.
 * If unassigned, cleanly defaults to the Zentrix platform.
 */
export function resolveTenantConfig(override?: string | Partial<TenantConfig>): TenantConfig {
  const base = DEFAULT_TENANT_CONFIG;

  const explicitId = typeof override === 'string' ? override : override?.id;
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  const rawId = explicitId || envTenant || 'default';
  const normalizedId = rawId.toLowerCase().trim();
  const isDefault = normalizedId === 'default' || normalizedId === 'zentrix';

  const customObj: Partial<TenantConfig> =
    typeof override === 'object' && override !== null ? override : {};

  // Formatted exchange name when dynamically derived from ID (e.g. 'okx' -> 'OKX', 'binance' -> 'Binance')
  const defaultExchangeNameFromId = isDefault
    ? base.exchange.name
    : normalizedId === 'okx'
      ? 'OKX'
      : normalizedId.charAt(0).toUpperCase() + normalizedId.slice(1);

  const exchangeId =
    customObj.exchange?.id ||
    process.env.NEXT_PUBLIC_EXCHANGE_ID ||
    (!isDefault ? normalizedId : base.exchange.id);

  const exchangeName =
    customObj.exchange?.name ||
    process.env.NEXT_PUBLIC_EXCHANGE_NAME ||
    (!isDefault ? defaultExchangeNameFromId : base.exchange.name);

  const brandName =
    customObj.brand?.name ||
    process.env.NEXT_PUBLIC_APP_NAME ||
    process.env.NEXT_PUBLIC_BRAND_NAME ||
    (!isDefault ? `Zentrix ${exchangeName}` : base.brand.name);

  const tagline =
    customObj.brand?.tagline ||
    process.env.NEXT_PUBLIC_APP_TAGLINE ||
    (!isDefault ? `Crypto Rebate & Affiliate Network on ${exchangeName}` : base.brand.tagline);

  const logoLight =
    customObj.brand?.logo?.light || process.env.NEXT_PUBLIC_APP_LOGO || base.brand.logo.light;
  const logoDark =
    customObj.brand?.logo?.dark || process.env.NEXT_PUBLIC_APP_LOGO || base.brand.logo.dark;
  const logoAlt = customObj.brand?.logo?.alt || `${brandName} Logo`;

  const primaryColor =
    customObj.theme?.primaryColor ||
    process.env.NEXT_PUBLIC_PRIMARY_COLOR ||
    base.theme?.primaryColor;

  const primaryForeground =
    customObj.theme?.primaryForeground ||
    process.env.NEXT_PUBLIC_PRIMARY_FOREGROUND ||
    base.theme?.primaryForeground;

  return {
    id: isDefault ? 'default' : normalizedId,
    brand: {
      ...base.brand,
      ...customObj.brand,
      name: brandName,
      tagline,
      logo: {
        ...base.brand.logo,
        ...customObj.brand?.logo,
        light: logoLight,
        dark: logoDark,
        alt: logoAlt
      },
      meta: {
        ...base.brand.meta,
        ...customObj.brand?.meta,
        title: brandName,
        description: `${exchangeName} Rebate & Commission System`
      }
    },
    exchange: {
      ...base.exchange,
      ...customObj.exchange,
      id: exchangeId,
      name: exchangeName
    },
    auth: {
      ...base.auth,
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
