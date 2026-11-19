import { describe, expect, it } from 'bun:test';
import { isTenantConfig } from '@/types/tenant';
import { DEFAULT_TENANT_CONFIG, resolveTenantConfig, TENANTS_MAP } from '@/config/current-tenant';

describe('Tenant Configurations & Presets', () => {
  it('validates default tenant config', () => {
    const config = resolveTenantConfig('default');
    expect(config.id).toBe('default');
    expect(isTenantConfig(config)).toBe(true);
    expect(config.brand.name).toBe('Zentrix Admin');
    expect(config.exchange.id).toBe('binance');
    expect(isTenantConfig(DEFAULT_TENANT_CONFIG)).toBe(true);
  });

  it('validates binance preset config', () => {
    const binanceConfig = resolveTenantConfig('binance');
    expect(binanceConfig.id).toBe('binance');
    expect(isTenantConfig(binanceConfig)).toBe(true);
    expect(binanceConfig.brand.name).toBe('Zentrix Binance');
    expect(binanceConfig.exchange.id).toBe('binance');
  });

  it('validates okx preset config', () => {
    const okxConfig = resolveTenantConfig('okx');
    expect(okxConfig.id).toBe('okx');
    expect(isTenantConfig(okxConfig)).toBe(true);
    expect(okxConfig.brand.name).toBe('Zentrix OKX');
    expect(okxConfig.exchange.id).toBe('okx');
  });

  it('includes default, binance, and okx in TENANTS_MAP', () => {
    expect(TENANTS_MAP.default).toBeDefined();
    expect(TENANTS_MAP.binance).toBeDefined();
    expect(TENANTS_MAP.okx).toBeDefined();
  });
});
