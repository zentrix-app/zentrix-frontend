import { describe, expect, it } from 'bun:test';
import { resolveTenantConfig, getCurrentTenant } from '@/config/current-tenant';

describe('Current Tenant Resolution', () => {
  it('returns default Zentrix config when no APP_TENANT is set', () => {
    const tenant = resolveTenantConfig(undefined);
    expect(tenant.id).toBe('default');
    expect(tenant.brand.name).toBe('Zentrix Admin');
    expect(tenant.exchange.id).toBe('zentrix');
    expect(tenant.exchange.name).toBe('Zentrix');
  });

  it('dynamically resolves binance config when APP_TENANT is "binance"', () => {
    const tenant = resolveTenantConfig('binance');
    expect(tenant.id).toBe('binance');
    expect(tenant.exchange.name).toBe('Binance');
    expect(tenant.brand.name).toBe('Zentrix Binance');
  });

  it('dynamically resolves okx config when APP_TENANT is "okx"', () => {
    const tenant = resolveTenantConfig('okx');
    expect(tenant.id).toBe('okx');
    expect(tenant.exchange.name).toBe('OKX');
    expect(tenant.brand.name).toBe('Zentrix OKX');
  });

  it('falls back to default Zentrix when "default" or "zentrix" is passed', () => {
    const tenantDefault = resolveTenantConfig('default');
    expect(tenantDefault.id).toBe('default');
    expect(tenantDefault.exchange.name).toBe('Zentrix');

    const tenantZentrix = resolveTenantConfig('zentrix');
    expect(tenantZentrix.id).toBe('default');
    expect(tenantZentrix.exchange.name).toBe('Zentrix');
  });

  it('resolves tenant from NEXT_PUBLIC_APP_TENANT env variable', () => {
    const originalNextPublic = process.env.NEXT_PUBLIC_APP_TENANT;
    const originalAppTenant = process.env.APP_TENANT;

    try {
      delete process.env.APP_TENANT;
      process.env.NEXT_PUBLIC_APP_TENANT = 'binance';
      expect(getCurrentTenant().id).toBe('binance');
      expect(getCurrentTenant().exchange.name).toBe('Binance');

      process.env.NEXT_PUBLIC_APP_TENANT = 'okx';
      expect(getCurrentTenant().id).toBe('okx');
      expect(getCurrentTenant().exchange.name).toBe('OKX');
    } finally {
      if (originalNextPublic !== undefined) {
        process.env.NEXT_PUBLIC_APP_TENANT = originalNextPublic;
      } else {
        delete process.env.NEXT_PUBLIC_APP_TENANT;
      }
      if (originalAppTenant !== undefined) {
        process.env.APP_TENANT = originalAppTenant;
      }
    }
  });
});
