import { describe, expect, it } from 'bun:test';
import {
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_PRIMARY_FOREGROUND,
  getThemeConfig,
  themeConfig
} from '@/config/theme.config';
import { resolveTenantConfig } from '@/config/current-tenant';

describe('Theme Configuration & Primary Color Resolution', () => {
  it('provides default theme tokens', () => {
    expect(DEFAULT_PRIMARY_COLOR).toBe('oklch(0.6509 0.1283 170.4258)');
    expect(DEFAULT_PRIMARY_FOREGROUND).toBe('oklch(1 0 0)');
    expect(themeConfig.primaryColor).toBeDefined();
  });

  it('resolves primary color dynamically from env variable', () => {
    const originalPrimary = process.env.NEXT_PUBLIC_PRIMARY_COLOR;
    try {
      process.env.NEXT_PUBLIC_PRIMARY_COLOR = 'oklch(0.795 0.184 86.047)';
      const config = getThemeConfig();
      expect(config.primaryColor).toBe('oklch(0.795 0.184 86.047)');
    } finally {
      if (originalPrimary !== undefined) {
        process.env.NEXT_PUBLIC_PRIMARY_COLOR = originalPrimary;
      } else {
        delete process.env.NEXT_PUBLIC_PRIMARY_COLOR;
      }
    }
  });

  it('provides theme configuration in all registered tenant presets', () => {
    const defaultConfig = resolveTenantConfig('default');
    expect(defaultConfig.theme?.primaryColor).toBeDefined();

    const binanceConfig = resolveTenantConfig('binance');
    expect(binanceConfig.theme?.primaryColor).toBe('oklch(0.795 0.184 86.047)');
    expect(binanceConfig.theme?.primaryForeground).toBe('oklch(0.145 0 0)');

    const okxConfig = resolveTenantConfig('okx');
    expect(okxConfig.theme?.primaryColor).toBe('oklch(0.55 0.25 142.5)');
    expect(okxConfig.theme?.primaryForeground).toBe('oklch(0.985 0 0)');
  });

  it('preserves tenant resolution fallback', () => {
    const defaultResolved = resolveTenantConfig(undefined);
    expect(defaultResolved.id).toBe('default');
    expect(defaultResolved.theme?.primaryColor).toBeDefined();

    const binanceResolved = resolveTenantConfig('binance');
    expect(binanceResolved.id).toBe('binance');
    expect(binanceResolved.theme?.primaryColor).toBe('oklch(0.795 0.184 86.047)');

    const okxResolved = resolveTenantConfig('okx');
    expect(okxResolved.id).toBe('okx');
    expect(okxResolved.theme?.primaryColor).toBe('oklch(0.55 0.25 142.5)');
  });
});
