import { describe, expect, it } from 'bun:test';
import { DEFAULT_THEME, THEMES, getTenantDefaultTheme } from '@/components/themes/theme.config';
import { defaultConfig } from '@/tenants/default/config';
import { binanceConfig } from '@/tenants/binance/config';
import { okxConfig } from '@/tenants/okx/config';
import { resolveTenantConfig } from '@/config/current-tenant';

describe('Tenant Theme Resolution & Dynamic Colors', () => {
  it('includes whatsapp, binance, and okx in THEMES list', () => {
    const themeValues = THEMES.map((t) => t.value);
    expect(themeValues).toContain('whatsapp');
    expect(themeValues).toContain('binance');
    expect(themeValues).toContain('okx');
  });

  it('correctly maps tenant ID to default theme', () => {
    expect(getTenantDefaultTheme('binance')).toBe('binance');
    expect(getTenantDefaultTheme('okx')).toBe('okx');
    expect(getTenantDefaultTheme('default')).toBe(DEFAULT_THEME);
    expect(getTenantDefaultTheme(undefined)).toBe(DEFAULT_THEME);
    expect(getTenantDefaultTheme('unknown-tenant')).toBe(DEFAULT_THEME);
  });

  it('provides theme configuration in all registered tenants', () => {
    expect(defaultConfig.theme?.themeName).toBe('whatsapp');
    expect(defaultConfig.theme?.primaryColor).toBeDefined();

    expect(binanceConfig.theme?.themeName).toBe('binance');
    expect(binanceConfig.theme?.primaryColor).toBe('oklch(0.795 0.184 86.047)');
    expect(binanceConfig.theme?.primaryForeground).toBe('oklch(0.145 0 0)');

    expect(okxConfig.theme?.themeName).toBe('okx');
    expect(okxConfig.theme?.primaryColor).toBe('oklch(0.55 0.25 142.5)');
    expect(okxConfig.theme?.primaryForeground).toBe('oklch(0.985 0 0)');
  });

  it('preserves tenant resolution fallback', () => {
    const defaultResolved = resolveTenantConfig(undefined);
    expect(defaultResolved.theme?.themeName).toBe('whatsapp');

    const binanceResolved = resolveTenantConfig('binance');
    expect(binanceResolved.theme?.themeName).toBe('binance');

    const okxResolved = resolveTenantConfig('okx');
    expect(okxResolved.theme?.themeName).toBe('okx');
  });
});
