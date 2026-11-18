import { TenantConfig } from '@/types/tenant';

export const binanceConfig: TenantConfig = {
  id: 'binance',
  brand: {
    name: 'Zentrix Binance',
    tagline: 'Binance Rebate & Commission System',
    logo: {
      light: '/tenants/binance/logo.svg',
      dark: '/tenants/binance/logo-dark.svg',
      alt: 'Binance Logo',
      width: 120,
      height: 32
    },
    favicon: '/tenants/binance/favicon.ico',
    meta: {
      title: 'Zentrix | Binance Partner Portal',
      description: 'Official Binance Rebate and Affiliate Management Portal'
    }
  },
  exchange: {
    id: 'binance',
    name: 'Binance',
    defaultCurrency: 'USDT',
    authRequirement: 'uid_only',
    supportUrl: 'https://binance.com'
  },
  auth: {
    provider: 'native',
    keycloak: {
      realm: 'zentrix-master',
      clientId: 'zentrix-binance-portal',
      url: 'https://auth.zentrix.io'
    }
  },
  theme: {
    themeName: 'binance',
    primaryColor: 'oklch(0.795 0.184 86.047)',
    primaryForeground: 'oklch(0.145 0 0)'
  }
};
