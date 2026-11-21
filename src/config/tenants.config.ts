import { AuthProvider, AuthRequirement, TenantConfig } from '@/types/tenant';
import { themeConfig } from './theme.config';

export enum TenantId {
  DEFAULT = 'default',
  ZENTRIX = 'zentrix',
  EXNESS = 'exness',
  BINANCE = 'binance',
  BYBIT = 'bybit',
  OKX = 'okx',
  BINGX = 'bingx'
}

export interface ExchangeMeta {
  id: string;
  name: string;
  chartColor: string;
  brokerUrl?: string;
  defaultCurrency: string;
}

export const EXCHANGE_METADATA_MAP: ReadonlyMap<string, ExchangeMeta> = new Map<
  string,
  ExchangeMeta
>([
  [
    TenantId.ZENTRIX,
    {
      id: TenantId.ZENTRIX,
      name: 'Zentrix',
      chartColor: '#0D9488',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.EXNESS,
    {
      id: TenantId.EXNESS,
      name: 'Exness',
      chartColor: '#F59E0B',
      brokerUrl: 'https://www.exness.com',
      defaultCurrency: 'USD'
    }
  ],
  [
    TenantId.BINANCE,
    {
      id: TenantId.BINANCE,
      name: 'Binance',
      chartColor: '#F3BA2F',
      brokerUrl: 'https://www.binance.com',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.BYBIT,
    {
      id: TenantId.BYBIT,
      name: 'Bybit',
      chartColor: '#FF9900',
      brokerUrl: 'https://www.bybit.com',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.OKX,
    {
      id: TenantId.OKX,
      name: 'OKX',
      chartColor: '#3E4149',
      brokerUrl: 'https://www.okx.com',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.BINGX,
    {
      id: TenantId.BINGX,
      name: 'BingX',
      chartColor: '#6366F1',
      brokerUrl: 'https://www.bingx.com',
      defaultCurrency: 'USDT'
    }
  ]
]);

export function getExchangeMeta(exchangeId: string): ExchangeMeta {
  const normalized = exchangeId.toLowerCase().trim();
  const found = EXCHANGE_METADATA_MAP.get(normalized);
  if (found) return found;

  return {
    id: normalized,
    name: normalized.charAt(0).toUpperCase() + normalized.slice(1),
    chartColor: '#6B7280',
    defaultCurrency: 'USDT'
  };
}

export const DEFAULT_TENANT_CONFIG: TenantConfig = {
  id: TenantId.DEFAULT,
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
    id: TenantId.ZENTRIX,
    name: 'Zentrix',
    defaultCurrency: 'USDT',
    authRequirement: AuthRequirement.UID_ONLY,
    chartColor: '#0D9488'
  },
  auth: {
    provider: AuthProvider.NATIVE
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

const EXNESS_TENANT_CONFIG: TenantConfig = {
  id: TenantId.EXNESS,
  brand: {
    name: 'Zentrix Exness',
    tagline: 'Automated Rebate Network on Exness',
    logo: {
      light: '/assets/logo.svg',
      dark: '/assets/logo.svg',
      alt: 'Exness Logo',
      width: 120,
      height: 32
    },
    favicon: '/assets/icon.png',
    meta: {
      title: 'Zentrix Exness Portal',
      description: 'Exness Rebate & Commission Management System'
    }
  },
  exchange: {
    id: TenantId.EXNESS,
    name: 'Exness',
    defaultCurrency: 'USD',
    authRequirement: AuthRequirement.UID_ONLY,
    brokerUrl: 'https://www.exness.com',
    chartColor: '#F59E0B'
  },
  auth: {
    provider: AuthProvider.NATIVE
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

const BINANCE_TENANT_CONFIG: TenantConfig = {
  id: TenantId.BINANCE,
  brand: {
    name: 'Zentrix Binance',
    tagline: 'Crypto Rebate & Affiliate Network on Binance',
    logo: {
      light: '/assets/logo.svg',
      dark: '/assets/logo.svg',
      alt: 'Binance Logo',
      width: 120,
      height: 32
    },
    favicon: '/assets/icon.png',
    meta: {
      title: 'Zentrix Binance Portal',
      description: 'Binance Rebate & Commission Management System'
    }
  },
  exchange: {
    id: TenantId.BINANCE,
    name: 'Binance',
    defaultCurrency: 'USDT',
    authRequirement: AuthRequirement.UID_ONLY,
    brokerUrl: 'https://www.binance.com',
    chartColor: '#F3BA2F'
  },
  auth: {
    provider: AuthProvider.NATIVE
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

const BYBIT_TENANT_CONFIG: TenantConfig = {
  id: TenantId.BYBIT,
  brand: {
    name: 'Zentrix Bybit',
    tagline: 'Crypto Rebate & Affiliate Network on Bybit',
    logo: {
      light: '/assets/logo.svg',
      dark: '/assets/logo.svg',
      alt: 'Bybit Logo',
      width: 120,
      height: 32
    },
    favicon: '/assets/icon.png',
    meta: {
      title: 'Zentrix Bybit Portal',
      description: 'Bybit Rebate & Commission Management System'
    }
  },
  exchange: {
    id: TenantId.BYBIT,
    name: 'Bybit',
    defaultCurrency: 'USDT',
    authRequirement: AuthRequirement.UID_ONLY,
    brokerUrl: 'https://www.bybit.com',
    chartColor: '#FF9900'
  },
  auth: {
    provider: AuthProvider.NATIVE
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

const OKX_TENANT_CONFIG: TenantConfig = {
  id: TenantId.OKX,
  brand: {
    name: 'Zentrix OKX',
    tagline: 'Crypto Rebate & Affiliate Network on OKX',
    logo: {
      light: '/assets/logo.svg',
      dark: '/assets/logo.svg',
      alt: 'OKX Logo',
      width: 120,
      height: 32
    },
    favicon: '/assets/icon.png',
    meta: {
      title: 'Zentrix OKX Portal',
      description: 'OKX Rebate & Commission Management System'
    }
  },
  exchange: {
    id: TenantId.OKX,
    name: 'OKX',
    defaultCurrency: 'USDT',
    authRequirement: AuthRequirement.UID_ONLY,
    brokerUrl: 'https://www.okx.com',
    chartColor: '#3E4149'
  },
  auth: {
    provider: AuthProvider.NATIVE
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

const BINGX_TENANT_CONFIG: TenantConfig = {
  id: TenantId.BINGX,
  brand: {
    name: 'Zentrix BingX',
    tagline: 'Crypto Rebate & Affiliate Network on BingX',
    logo: {
      light: '/assets/logo.svg',
      dark: '/assets/logo.svg',
      alt: 'BingX Logo',
      width: 120,
      height: 32
    },
    favicon: '/assets/icon.png',
    meta: {
      title: 'Zentrix BingX Portal',
      description: 'BingX Rebate & Commission Management System'
    }
  },
  exchange: {
    id: TenantId.BINGX,
    name: 'BingX',
    defaultCurrency: 'USDT',
    authRequirement: AuthRequirement.UID_ONLY,
    brokerUrl: 'https://www.bingx.com',
    chartColor: '#6366F1'
  },
  auth: {
    provider: AuthProvider.NATIVE
  },
  theme: {
    primaryColor: themeConfig.primaryColor,
    primaryForeground: themeConfig.primaryForeground
  }
};

export const TENANT_REGISTRY: ReadonlyMap<string, TenantConfig> = new Map<string, TenantConfig>([
  [TenantId.DEFAULT, DEFAULT_TENANT_CONFIG],
  [TenantId.ZENTRIX, DEFAULT_TENANT_CONFIG],
  [TenantId.EXNESS, EXNESS_TENANT_CONFIG],
  [TenantId.BINANCE, BINANCE_TENANT_CONFIG],
  [TenantId.BYBIT, BYBIT_TENANT_CONFIG],
  [TenantId.OKX, OKX_TENANT_CONFIG],
  [TenantId.BINGX, BINGX_TENANT_CONFIG]
]);
