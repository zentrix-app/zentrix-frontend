/**
 * Dedicated Single-Broker / Tenant Configuration
 *
 * In Zentrix single-broker white-label architecture, this deployment instance
 * serves one dedicated broker. Tenant ID and broker details are dynamically configured
 * via environment variables.
 */

export const ACTIVE_TENANT = {
  id: process.env.NEXT_PUBLIC_TENANT_ID || '00000000-0000-0000-0000-000000005101',
  code: process.env.NEXT_PUBLIC_BROKER_CODE || 'sim',
  name:
    process.env.NEXT_PUBLIC_BROKER_NAME || process.env.NEXT_PUBLIC_APP_NAME || 'Zentrix Exchange',
  platform: (process.env.NEXT_PUBLIC_BROKER_PLATFORM || 'MT5') as 'MT4' | 'MT5',
  currency: process.env.NEXT_PUBLIC_BROKER_CURRENCY || 'USD'
};

export const getActiveTenantId = (): string => ACTIVE_TENANT.id;
