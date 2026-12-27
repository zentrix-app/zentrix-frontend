import { AuthProvider, AuthRequirement, TenantConfig } from '@/types/tenant';
import { themeConfig } from '../theme.config';
import { EXCHANGE_METADATA_MAP } from './exchange-meta';
import { TenantId } from './tenant-id';

const LOGO_LIGHT_PATH = '/assets/logo-light.svg';
const LOGO_DARK_PATH = '/assets/logo.svg';
const FAVICON_PATH = '/assets/icon.png';
const LOGO_WIDTH = 120;
const LOGO_HEIGHT = 32;

const sharedTheme = () => ({
  primaryColor: themeConfig.primaryColor,
  primaryForeground: themeConfig.primaryForeground
});

const buildLogo = (alt: string) => ({
  light: LOGO_LIGHT_PATH,
  dark: LOGO_DARK_PATH,
  alt,
  width: LOGO_WIDTH,
  height: LOGO_HEIGHT
});

export const DEFAULT_TENANT_CONFIG: TenantConfig = {
  id: TenantId.DEFAULT,
  brand: {
    name: 'Zentrix',
    tagline: 'Next-Gen Crypto Rebate Platform',
    logo: buildLogo('Zentrix Logo'),
    favicon: FAVICON_PATH,
    meta: {
      title: 'Zentrix Portal',
      description: 'Zentrix Crypto Rebate Platform'
    }
  },
  exchange: {
    id: TenantId.ZENTRIX,
    name: 'Zentrix',
    defaultCurrency: 'USDT',
    authRequirement: AuthRequirement.UID_ONLY,
    chartColor: '#00FF7F'
  },
  auth: { provider: AuthProvider.NATIVE },
  theme: sharedTheme()
};

function createExchangeTenantConfig(id: TenantId, tagline: string): TenantConfig {
  const meta = EXCHANGE_METADATA_MAP.get(id);
  if (!meta) throw new Error(`Missing exchange metadata for tenant "${id}"`);

  return {
    id,
    brand: {
      name: `Zentrix ${meta.name}`,
      tagline,
      logo: buildLogo(`${meta.name} Logo`),
      favicon: FAVICON_PATH,
      meta: {
        title: `Zentrix ${meta.name} Portal`,
        description: `${meta.name} Rebate & Commission Management System`
      }
    },
    exchange: {
      id: meta.id,
      name: meta.name,
      defaultCurrency: meta.defaultCurrency,
      authRequirement: AuthRequirement.UID_ONLY,
      brokerUrl: meta.brokerUrl,
      chartColor: meta.chartColor
    },
    auth: { provider: AuthProvider.NATIVE },
    theme: sharedTheme()
  };
}

const affiliateTagline = (name: string) => `Crypto Rebate & Affiliate Network on ${name}`;

export const EXNESS_TENANT_CONFIG = createExchangeTenantConfig(
  TenantId.EXNESS,
  'Automated Rebate Network on Exness'
);
export const BINANCE_TENANT_CONFIG = createExchangeTenantConfig(
  TenantId.BINANCE,
  affiliateTagline('Binance')
);
export const BYBIT_TENANT_CONFIG = createExchangeTenantConfig(
  TenantId.BYBIT,
  affiliateTagline('Bybit')
);
export const OKX_TENANT_CONFIG = createExchangeTenantConfig(TenantId.OKX, affiliateTagline('OKX'));
export const BINGX_TENANT_CONFIG = createExchangeTenantConfig(
  TenantId.BINGX,
  affiliateTagline('BingX')
);
