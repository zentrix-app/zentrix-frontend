import { TenantConfig } from '@/types/tenant';
import { themeConfig } from './theme.config';

export const DEFAULT_TENANT_CONFIG: TenantConfig = {
  id: 'default',
  brand: {
    name: 'Zentrix Admin',
    tagline: 'Next-Gen Crypto Rebate Platform',
    logo: {
      light: '/logo.svg',
      dark: '/logo-dark.svg',
      alt: 'Zentrix Logo',
      width: 120,
      height: 32
    },
    favicon: '/favicon.ico',
    meta: {
      title: 'Zentrix Admin Portal',
      description: 'Zentrix Crypto Broker and Rebate Management System'
    }
  },
  exchange: {
    id: 'binance',
    name: 'Binance Default',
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
 * Built-in presets for white-label exchange instances (Binance, OKX, etc.)
 * Easily selected via APP_TENANT or NEXT_PUBLIC_APP_TENANT env variable.
 */
export const TENANT_PRESETS: Record<string, Partial<TenantConfig>> = {
  binance: {
    id: 'binance',
    brand: {
      name: 'Zentrix Binance',
      tagline: 'Crypto Rebate & Affiliate Network on Binance',
      logo: {
        light: '/logo.svg',
        dark: '/logo-dark.svg',
        alt: 'Binance Logo',
        width: 120,
        height: 32
      },
      favicon: '/favicon.ico',
      meta: {
        title: 'Zentrix Binance Portal',
        description: 'Binance Rebate & Commission System'
      }
    },
    exchange: {
      id: 'binance',
      name: 'Binance',
      defaultCurrency: 'USDT',
      authRequirement: 'uid_only'
    },
    auth: {
      provider: 'native'
    },
    theme: {
      primaryColor: 'oklch(0.795 0.184 86.047)',
      primaryForeground: 'oklch(0.145 0 0)'
    }
  },
  okx: {
    id: 'okx',
    brand: {
      name: 'Zentrix OKX',
      tagline: 'Crypto Rebate & Affiliate Network on OKX',
      logo: {
        light: '/logo.svg',
        dark: '/logo-dark.svg',
        alt: 'OKX Logo',
        width: 120,
        height: 32
      },
      favicon: '/favicon.ico',
      meta: {
        title: 'Zentrix OKX Portal',
        description: 'OKX Rebate & Commission System'
      }
    },
    exchange: {
      id: 'okx',
      name: 'OKX',
      defaultCurrency: 'USDT',
      authRequirement: 'uid_only'
    },
    auth: {
      provider: 'native'
    },
    theme: {
      primaryColor: 'oklch(0.55 0.25 142.5)',
      primaryForeground: 'oklch(0.985 0 0)'
    }
  }
};

export function resolveTenantConfig(tenantId?: string): TenantConfig {
  const normalizedId = (tenantId || 'default').toLowerCase().trim();
  const preset = TENANT_PRESETS[normalizedId];

  // Base fallback is DEFAULT_TENANT_CONFIG
  const base = DEFAULT_TENANT_CONFIG;
  const isDefault = normalizedId === 'default' || !preset;

  const id = isDefault ? 'default' : preset?.id || normalizedId;
  const brandName = process.env.NEXT_PUBLIC_APP_NAME || preset?.brand?.name || base.brand.name;
  const exchangeId =
    process.env.NEXT_PUBLIC_EXCHANGE_ID || preset?.exchange?.id || base.exchange.id;
  const exchangeName =
    process.env.NEXT_PUBLIC_EXCHANGE_NAME || preset?.exchange?.name || base.exchange.name;
  const primaryColor =
    process.env.NEXT_PUBLIC_PRIMARY_COLOR ||
    preset?.theme?.primaryColor ||
    base.theme?.primaryColor;
  const primaryForeground =
    process.env.NEXT_PUBLIC_PRIMARY_FOREGROUND ||
    preset?.theme?.primaryForeground ||
    base.theme?.primaryForeground;

  return {
    id,
    brand: {
      ...base.brand,
      ...preset?.brand,
      name: brandName,
      meta: {
        ...base.brand.meta,
        ...preset?.brand?.meta,
        title: brandName
      }
    },
    exchange: {
      ...base.exchange,
      ...preset?.exchange,
      id: exchangeId,
      name: exchangeName
    },
    auth: {
      ...base.auth,
      ...preset?.auth
    },
    theme: {
      primaryColor,
      primaryForeground
    }
  };
}

export function getCurrentTenant(): TenantConfig {
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  return resolveTenantConfig(envTenant);
}

export const CURRENT_TENANT: TenantConfig = getCurrentTenant();

export const TENANTS_MAP: Record<string, TenantConfig> = {
  default: resolveTenantConfig('default'),
  binance: resolveTenantConfig('binance'),
  okx: resolveTenantConfig('okx')
};
