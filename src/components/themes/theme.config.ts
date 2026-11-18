/**
 * Default theme that loads when no user preference is set
 * Change this value to set a different default theme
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

export function getTenantDefaultTheme(tenantId?: string): string {
  if (tenantId === 'binance') return 'binance';
  if (tenantId === 'okx') return 'okx';
  return DEFAULT_THEME;
}
