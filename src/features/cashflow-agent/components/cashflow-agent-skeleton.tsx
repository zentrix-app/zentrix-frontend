'use client';

import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { UserTier, useAppUser } from '@/lib/auth';

const FINDINGS = [0, 1];

/** Traders have no product analysis and no rate to try. */
export function CashflowAgentSkeleton() {
  const { user } = useAppUser();
  const hasNetwork = user?.tier !== UserTier.F2;

  return (
    <PageShellSkeleton
      hasEyebrow={false}
      actions={['w-[238px]', 'w-10', 'w-11 min-[701px]:w-[98px]']}
    >
      <ZGrid>
        <ZCard tint span={12}>
          <ZCardBody className='gap-2 pt-6 max-[700px]:pt-4'>
            <SkeletonLine className='w-48' />
            <SkeletonLine className='h-12 w-56 max-[700px]:h-[37px] max-[700px]:w-48' />
            <SkeletonLine className='h-[22px] w-full max-w-[70ch]' />
          </ZCardBody>
        </ZCard>
        <ZCard span={12}>
          <ZCardHeader title={<SkeletonLine className='h-[22px] w-28' />} />
          <ZCardBody className='grid grid-cols-1 gap-3 pt-3 md:grid-cols-2'>
            {FINDINGS.map((finding) => (
              <Skeleton key={finding} className='h-[134px] rounded-2xl' />
            ))}
          </ZCardBody>
        </ZCard>
        {hasNetwork && <Skeleton variant='card' className='col-span-12 h-[380px]' />}
      </ZGrid>
    </PageShellSkeleton>
  );
}
