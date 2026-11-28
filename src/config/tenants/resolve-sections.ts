import type {
  TenantAuthConfig,
  TenantBrandConfig,
  TenantConfig,
  TenantExchangeConfig
} from '@/types/tenant';
import { getExchangeMeta } from './exchange-meta';
import { TenantId } from './tenant-id';

type Override = Partial<TenantConfig>;

const BASE_TENANT_IDS = new Set<string>([TenantId.DEFAULT, TenantId.ZENTRIX]);

export const isBaseTenantId = (id: string): boolean => BASE_TENANT_IDS.has(id);

export function resolveRawTenantId(override?: string | Override): string {
  const explicitId = typeof override === 'string' ? override : override?.id;
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  return (explicitId || envTenant || TenantId.DEFAULT).toLowerCase().trim();
}

export function resolveTenantIdentity(
  normalizedId: string,
  registered: TenantConfig
): TenantConfig['id'] {
  if (isBaseTenantId(normalizedId)) return TenantId.DEFAULT;
  return registered.id !== TenantId.DEFAULT ? registered.id : normalizedId;
}

export function resolveExchange(
  normalizedId: string,
  registered: TenantConfig,
  custom: Override
): TenantExchangeConfig {
  const meta = getExchangeMeta(custom.exchange?.id || normalizedId);
  const fallbackId = isBaseTenantId(normalizedId) ? registered.exchange.id : normalizedId;
  return {
    ...registered.exchange,
    ...custom.exchange,
    id: custom.exchange?.id || process.env.NEXT_PUBLIC_EXCHANGE_ID || fallbackId,
    name:
      custom.exchange?.name ||
      process.env.NEXT_PUBLIC_EXCHANGE_NAME ||
      registered.exchange.name ||
      meta.name,
    chartColor: registered.exchange.chartColor || meta.chartColor
  };
}

export function resolveBrand(
  registered: TenantConfig,
  custom: Override,
  exchangeName: string
): TenantBrandConfig {
  const { brand } = registered;
  const name =
    custom.brand?.name ||
    process.env.NEXT_PUBLIC_APP_NAME ||
    process.env.NEXT_PUBLIC_BRAND_NAME ||
    brand.name;
  const envLogo = process.env.NEXT_PUBLIC_APP_LOGO;
  return {
    ...brand,
    ...custom.brand,
    name,
    tagline:
      custom.brand?.tagline ||
      process.env.NEXT_PUBLIC_APP_TAGLINE ||
      brand.tagline ||
      `Crypto Rebate & Affiliate Network on ${exchangeName}`,
    logo: {
      ...brand.logo,
      ...custom.brand?.logo,
      light: custom.brand?.logo?.light || envLogo || brand.logo.light,
      dark: custom.brand?.logo?.dark || envLogo || brand.logo.dark,
      alt: custom.brand?.logo?.alt || `${name} Logo`
    },
    meta: {
      ...brand.meta,
      ...custom.brand?.meta,
      title: name,
      description: `${exchangeName} Rebate & Commission System`
    }
  };
}

export function resolveTheme(registered: TenantConfig, custom: Override) {
  return {
    primaryColor:
      custom.theme?.primaryColor ||
      process.env.NEXT_PUBLIC_PRIMARY_COLOR ||
      registered.theme?.primaryColor,
    primaryForeground:
      custom.theme?.primaryForeground ||
      process.env.NEXT_PUBLIC_PRIMARY_FOREGROUND ||
      registered.theme?.primaryForeground
  };
}

export const mergeAuth = (registered: TenantConfig, custom: Override): TenantAuthConfig => ({
  ...registered.auth,
  ...custom.auth
});
