import { TenantConfig } from '@/types/tenant';

export const okxConfig: TenantConfig = {
  id: 'okx',
  brand: {
    name: 'Zentrix OKX',
    tagline: 'OKX Rebate & Commission System',
    logo: {
      light: '/tenants/okx/logo.svg',
      dark: '/tenants/okx/logo-dark.svg',
      alt: 'OKX Logo',
      width: 120,
      height: 32
    },
    favicon: '/tenants/okx/favicon.ico',
    meta: {
      title: 'Zentrix | OKX Partner Portal',
      description: 'Official OKX Rebate and Affiliate Management Portal'
    }
  },
  exchange: {
    id: 'okx',
    name: 'OKX',
    defaultCurrency: 'USDT',
    authRequirement: 'api_key',
    supportUrl: 'https://okx.com'
  },
  auth: {
    provider: 'native',
    keycloak: {
      realm: 'zentrix-master',
      clientId: 'zentrix-okx-portal',
      url: 'https://auth.zentrix.io'
    }
  },
  theme: {
    themeName: 'okx',
    primaryColor: 'oklch(0.55 0.25 142.5)',
    primaryForeground: 'oklch(0.985 0 0)'
  }
};
