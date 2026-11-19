import { describe, expect, it } from 'bun:test';
import { resolveTenantConfig, getCurrentTenant } from '@/config/current-tenant';

describe('Current Tenant Resolution', () => {
  it('returns default config when no APP_TENANT is set', () => {
    const tenant = resolveTenantConfig(undefined);
    expect(tenant.id).toBe('default');
  });

  it('returns binance config when APP_TENANT is "binance"', () => {
    const tenant = resolveTenantConfig('binance');
    expect(tenant.id).toBe('binance');
    expect(tenant.exchange.name).toBe('Binance');
  });

  it('returns okx config when APP_TENANT is "okx"', () => {
    const tenant = resolveTenantConfig('okx');
    expect(tenant.id).toBe('okx');
    expect(tenant.exchange.name).toBe('OKX');
  });

  it('falls back to default config if unknown tenant id is provided', () => {
    const tenant = resolveTenantConfig('non-existent');
    expect(tenant.id).toBe('default');
  });

  it('resolves tenant from NEXT_PUBLIC_APP_TENANT env variable', () => {
    const originalNextPublic = process.env.NEXT_PUBLIC_APP_TENANT;
    const originalAppTenant = process.env.APP_TENANT;

    try {
      delete process.env.APP_TENANT;
      process.env.NEXT_PUBLIC_APP_TENANT = 'binance';
      expect(getCurrentTenant().id).toBe('binance');

      process.env.NEXT_PUBLIC_APP_TENANT = 'okx';
      expect(getCurrentTenant().id).toBe('okx');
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
