'use client';

import { useAppUser } from '@/lib/auth';

export const UNKNOWN_BROKER = '—';

/** Name of the signed-in member's broker as the backend has it, never a name from the build. */
export function useBrokerName(): string {
  return useAppUser().user?.brokerName || UNKNOWN_BROKER;
}
