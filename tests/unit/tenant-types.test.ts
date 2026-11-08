import { describe, expect, it } from 'bun:test';
import { isTenantConfig, type TenantConfig } from '@/types/tenant';

describe('Tenant Types & Validation', () => {
  it('validates a valid TenantConfig object', () => {
    const validConfig: TenantConfig = {
      id: 'binance',
      brand: {
        name: 'Zentrix Binance',
        tagline: 'Crypto Rebates on Binance',
        logo: {
          light: '/tenants/binance/logo.svg',
          dark: '/tenants/binance/logo-dark.svg',
          alt: 'Binance Logo'
        },
        favicon: '/tenants/binance/favicon.ico',
        meta: {
          title: 'Zentrix Binance Portal',
          description: 'Manage Binance Rebates'
        }
      },
      exchange: {
        id: 'binance',
        name: 'Binance',
        defaultCurrency: 'USDT',
        authRequirement: 'uid_only'
      },
      auth: {
        provider: 'native'
      }
    };

    expect(isTenantConfig(validConfig)).toBe(true);
  });

  it('rejects invalid objects lacking required fields', () => {
    const invalidConfig = {
      id: 'invalid-tenant'
    };

    expect(isTenantConfig(invalidConfig)).toBe(false);
  });
});
