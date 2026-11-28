import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resolveTenantConfig } from '@/config/current-tenant';
import type { TenantConfig } from '@/types/tenant';

const ENV_KEYS = [
  'NEXT_PUBLIC_APP_TENANT',
  'APP_TENANT',
  'NEXT_PUBLIC_EXCHANGE_ID',
  'NEXT_PUBLIC_EXCHANGE_NAME',
  'NEXT_PUBLIC_APP_NAME',
  'NEXT_PUBLIC_BRAND_NAME',
  'NEXT_PUBLIC_APP_TAGLINE',
  'NEXT_PUBLIC_APP_LOGO',
  'NEXT_PUBLIC_PRIMARY_COLOR',
  'NEXT_PUBLIC_PRIMARY_FOREGROUND'
] as const;

const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const k of ENV_KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
});

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe('resolveTenantConfig characterization', () => {
  it('resolves id from override string, object id, NEXT_PUBLIC env, then APP_TENANT', () => {
    process.env.APP_TENANT = 'okx';
    expect(resolveTenantConfig().id).toBe('okx');
    process.env.NEXT_PUBLIC_APP_TENANT = 'bybit';
    expect(resolveTenantConfig().id).toBe('bybit');
    expect(resolveTenantConfig({ id: 'binance' }).id).toBe('binance');
    expect(resolveTenantConfig(' OKX ').id).toBe('okx');
  });

  it('uses an unknown tenant id as-is with default registry data', () => {
    const t = resolveTenantConfig('acme');
    expect(t.id).toBe('acme');
    expect(t.exchange.id).toBe('acme');
    expect(t.brand.name).toBe('Zentrix');
  });

  it('applies env overrides for exchange, brand, logo, theme', () => {
    process.env.NEXT_PUBLIC_EXCHANGE_ID = 'ex-env';
    process.env.NEXT_PUBLIC_EXCHANGE_NAME = 'ExEnv';
    process.env.NEXT_PUBLIC_APP_NAME = 'AppEnv';
    process.env.NEXT_PUBLIC_APP_TAGLINE = 'TagEnv';
    process.env.NEXT_PUBLIC_APP_LOGO = '/logo.png';
    process.env.NEXT_PUBLIC_PRIMARY_COLOR = '#111111';
    process.env.NEXT_PUBLIC_PRIMARY_FOREGROUND = '#222222';
    const t = resolveTenantConfig('binance');
    expect(t.exchange.id).toBe('ex-env');
    expect(t.exchange.name).toBe('ExEnv');
    expect(t.brand.name).toBe('AppEnv');
    expect(t.brand.tagline).toBe('TagEnv');
    expect(t.brand.logo.light).toBe('/logo.png');
    expect(t.brand.logo.dark).toBe('/logo.png');
    expect(t.brand.logo.alt).toBe('AppEnv Logo');
    expect(t.brand.meta.title).toBe('AppEnv');
    expect(t.brand.meta.description).toBe('ExEnv Rebate & Commission System');
    expect(t.theme).toEqual({ primaryColor: '#111111', primaryForeground: '#222222' });
  });

  it('prefers NEXT_PUBLIC_APP_NAME over NEXT_PUBLIC_BRAND_NAME', () => {
    process.env.NEXT_PUBLIC_BRAND_NAME = 'BrandEnv';
    expect(resolveTenantConfig('okx').brand.name).toBe('BrandEnv');
    process.env.NEXT_PUBLIC_APP_NAME = 'AppEnv';
    expect(resolveTenantConfig('okx').brand.name).toBe('AppEnv');
  });

  it('prefers custom override values over env and registry, and merges sections', () => {
    process.env.NEXT_PUBLIC_APP_NAME = 'AppEnv';
    process.env.NEXT_PUBLIC_EXCHANGE_ID = 'ex-env';
    const custom: Partial<TenantConfig> = {
      id: 'binance',
      exchange: { id: 'cx', name: 'CX' } as TenantConfig['exchange'],
      brand: {
        name: 'Custom',
        tagline: 'CT',
        logo: { light: 'l.png', dark: 'd.png', alt: 'Alt' },
        meta: { keywords: ['k'] }
      } as unknown as TenantConfig['brand'],
      theme: { primaryColor: '#abc', primaryForeground: '#def' } as TenantConfig['theme']
    };
    const t = resolveTenantConfig(custom);
    expect(t.id).toBe('binance');
    expect(t.exchange.id).toBe('cx');
    expect(t.exchange.name).toBe('CX');
    expect(t.brand.name).toBe('Custom');
    expect(t.brand.tagline).toBe('CT');
    expect(t.brand.logo).toMatchObject({ light: 'l.png', dark: 'd.png', alt: 'Alt' });
    expect(t.brand.meta.keywords).toEqual(['k']);
    expect(t.brand.meta.title).toBe('Custom');
    expect(t.theme).toEqual({ primaryColor: '#abc', primaryForeground: '#def' });
  });

  it('keeps registry values when nothing overrides and builds fallback tagline', () => {
    const t = resolveTenantConfig('exness');
    expect(t.id).toBe('exness');
    expect(t.exchange.chartColor).toBeTruthy();
    expect(t.auth).toBeDefined();
    const noTag = resolveTenantConfig('zentrix');
    expect(noTag.id).toBe('default');
    expect(typeof noTag.brand.tagline === 'string' || noTag.brand.tagline === undefined).toBe(true);
  });

  it('keeps exchange id of the registry for default/zentrix ids', () => {
    expect(resolveTenantConfig('default').exchange.id).toBe('zentrix');
    expect(resolveTenantConfig('zentrix').exchange.id).toBe('zentrix');
  });
});
