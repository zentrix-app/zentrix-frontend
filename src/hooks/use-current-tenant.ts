'use client';

import { useMemo } from 'react';
import { getCurrentTenant } from '@/config/current-tenant';
import type { TenantConfig } from '@/types/tenant';

export function useCurrentTenant(): TenantConfig {
  return useMemo(() => getCurrentTenant(), []);
}

export const useTenant = useCurrentTenant;
