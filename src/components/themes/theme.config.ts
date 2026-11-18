import { resolveTenantConfig } from '@/config/current-tenant';

/**
 * Default theme that loads when no tenant or user preference is set
 */
export const DEFAULT_THEME = 'whatsapp';

export const THEMES = [
  {
    name: 'Whatsapp (Default)',
    value: 'whatsapp'
  },
  {
    name: 'Binance (Gold)',
    value: 'binance'
  },
  {
    name: 'OKX (Dark Emerald)',
    value: 'okx'
  }
] as const;

/**
 * Resolves the default brand theme dynamically from the tenant's configuration.
 * Avoids hardcoded if/else switches and enables true plug-and-play white-label themes.
 */
export function getTenantDefaultTheme(tenantId?: string): string {
  const config = resolveTenantConfig(tenantId);
  return config.theme?.themeName || DEFAULT_THEME;
}
