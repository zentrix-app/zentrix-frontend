'use client';

import { useAppUser } from '@/lib/auth';
import type { ReferralStatus } from '@/lib/auth/types';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import type { ViewPersona } from '@/lib/view-persona';

export interface HomeViewer {
  tenantId?: string;
  tenantUserId?: string;
  name: string;
  // Undefined while unknown (wallet-svc /tree/me unavailable)
  referralStatus?: ReferralStatus;
}

// Persona ids are only a dev-preview fallback once auth has settled without tenant claims
export function useHomeViewer(persona: ViewPersona): HomeViewer {
  const { user, isLoaded } = useAppUser();
  const personaMeta = SHELL_PERSONAS[persona];
  if (!isLoaded) return { name: '' };

  return {
    tenantId: user?.tenantId || personaMeta?.tenantId,
    tenantUserId: user?.tenantUserId || personaMeta?.tenantUserId,
    name: user?.name ?? '',
    referralStatus: user?.referralStatus
  };
}
