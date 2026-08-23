import { describe, expect, it } from 'bun:test';
import { getCurrentTenant, resolveTenantConfig } from '@/config/current-tenant';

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
});
