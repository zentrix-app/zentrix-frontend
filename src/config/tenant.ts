/**
 * Dedicated Single-Broker / Tenant Configuration
 *
 * In Zentrix single-broker white-label architecture, this deployment instance
 * serves one dedicated broker. Tenant ID and broker details are dynamically configured
 * via environment variables. Data calls must use the signed-in user's tenant id from
 * the token; ACTIVE_TENANT is for branding and deployment config only.
 */

// Local seed tenant; only acceptable outside production
const DEV_SEED_TENANT_ID = '00000000-0000-0000-0000-000000005101';

function resolveTenantId(): string {
  const fromEnv = process.env.NEXT_PUBLIC_TENANT_ID;
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === 'production') {
    console.warn('[tenant] NEXT_PUBLIC_TENANT_ID is not set; falling back to the dev seed tenant');
  }
  return DEV_SEED_TENANT_ID;
}

export const ACTIVE_TENANT = {
  id: resolveTenantId(),
  code: process.env.NEXT_PUBLIC_BROKER_CODE || 'sim',
  name:
    process.env.NEXT_PUBLIC_BROKER_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'Zentrix Exchange',
  platform: (process.env.NEXT_PUBLIC_BROKER_PLATFORM || 'MT5') as 'MT4' | 'MT5',
  currency: process.env.NEXT_PUBLIC_BROKER_CURRENCY || 'USD'
};
