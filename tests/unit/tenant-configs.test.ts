import { describe, expect, it } from 'bun:test';
import { isTenantConfig } from '@/types/tenant';
import { defaultConfig } from '@/tenants/default/config';
import { binanceConfig } from '@/tenants/binance/config';
import { okxConfig } from '@/tenants/okx/config';

describe('Tenant Configurations', () => {
  it('validates defaultConfig', () => {
    expect(defaultConfig.id).toBe('default');
    expect(isTenantConfig(defaultConfig)).toBe(true);
    expect(defaultConfig.brand.name).toBe('Zentrix Admin');
    expect(defaultConfig.exchange.id).toBe('binance');
  });

  it('validates binanceConfig', () => {
    expect(binanceConfig.id).toBe('binance');
    expect(isTenantConfig(binanceConfig)).toBe(true);
    expect(binanceConfig.brand.name).toBe('Zentrix Binance');
    expect(binanceConfig.exchange.id).toBe('binance');
    expect(binanceConfig.auth.keycloak?.clientId).toBe('zentrix-binance-portal');
  });

  it('validates okxConfig', () => {
    expect(okxConfig.id).toBe('okx');
    expect(isTenantConfig(okxConfig)).toBe(true);
    expect(okxConfig.brand.name).toBe('Zentrix OKX');
    expect(okxConfig.exchange.id).toBe('okx');
    expect(okxConfig.auth.keycloak?.clientId).toBe('zentrix-okx-portal');
  });
});
