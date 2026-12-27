'use client';

import { BranchPageSkeleton } from '@/features/network/components/branch-page-skeleton';
import { NetworkPageSkeleton } from '@/features/network/components/network-page-skeleton';
import { UserTier, useAppUser } from '@/lib/auth';

export default function NetworkLoading() {
  const { user } = useAppUser();
  return user?.tier === UserTier.F1 ? <BranchPageSkeleton /> : <NetworkPageSkeleton />;
}
