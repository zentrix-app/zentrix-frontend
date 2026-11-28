'use client';

import { useAppUser } from '@/lib/auth';
import type { ReferralStatus } from '@/lib/auth/types';

export interface HomeViewer {
  tenantId?: string;
  tenantUserId?: string;
  name: string;
  // Undefined while unknown (auth-svc /me unavailable)
  referralStatus?: ReferralStatus;
  referralCode?: string;
  linkedSince?: string;
}

// Ids come only from the signed-in user; queries stay disabled until they are known
export function useHomeViewer(): HomeViewer {
  const { user, isLoaded } = useAppUser();
  if (!isLoaded || !user) return { name: '' };

  return {
    tenantId: user.tenantId,
    tenantUserId: user.tenantUserId,
    name: user.name ?? '',
    referralStatus: user.referralStatus,
    referralCode: user.referralCode,
    linkedSince: user.createdAt?.slice(0, 10)
  };
}
