import { describe, expect, it } from 'bun:test';
import { isTenantConfig } from '@/types/tenant';
import { DEFAULT_TENANT_CONFIG, resolveTenantConfig } from '@/config/current-tenant';

describe('Tenant Configurations & Dynamic Resolution', () => {
  it('validates default tenant config as Zentrix', () => {
    const config = resolveTenantConfig('default');
    expect(config.id).toBe('default');
    expect(isTenantConfig(config)).toBe(true);
    expect(config.brand.name).toBe('Zentrix Admin');
    expect(config.exchange.id).toBe('zentrix');
    expect(config.exchange.name).toBe('Zentrix');
    expect(isTenantConfig(DEFAULT_TENANT_CONFIG)).toBe(true);
  });

  it('dynamically resolves binance exchange config', () => {
    const binanceConfig = resolveTenantConfig('binance');
    expect(binanceConfig.id).toBe('binance');
    expect(isTenantConfig(binanceConfig)).toBe(true);
    expect(binanceConfig.brand.name).toBe('Zentrix Binance');
    expect(binanceConfig.exchange.id).toBe('binance');
    expect(binanceConfig.exchange.name).toBe('Binance');
  });

  it('dynamically resolves okx exchange config', () => {
    const okxConfig = resolveTenantConfig('okx');
    expect(okxConfig.id).toBe('okx');
    expect(isTenantConfig(okxConfig)).toBe(true);
    expect(okxConfig.brand.name).toBe('Zentrix OKX');
    expect(okxConfig.exchange.id).toBe('okx');
    expect(okxConfig.exchange.name).toBe('OKX');
  });

  it('dynamically resolves custom object override without record mapping', () => {
    const custom = resolveTenantConfig({
      brand: {
        name: 'Zentrix Bybit',
        tagline: 'Bybit Network',
        logo: { light: '/logo.svg', dark: '/logo.svg', alt: 'Bybit Logo' },
        favicon: '/favicon.ico',
        meta: { title: 'Bybit Portal', description: 'Bybit Rebates' }
      },
      exchange: {
        id: 'bybit',
        name: 'Bybit',
        defaultCurrency: 'USDT',
        authRequirement: 'uid_only'
      }
    });

    expect(custom.exchange.name).toBe('Bybit');
    expect(custom.brand.name).toBe('Zentrix Bybit');
    expect(isTenantConfig(custom)).toBe(true);
  });
});
