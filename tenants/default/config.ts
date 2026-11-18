import { TenantConfig } from '@/types/tenant';

export const defaultConfig: TenantConfig = {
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
    themeName: 'whatsapp',
    primaryColor: 'oklch(0.6509 0.1283 170.4258)'
  }
};
