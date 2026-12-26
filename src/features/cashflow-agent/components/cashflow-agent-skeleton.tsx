'use client';

import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { UserTier, useAppUser } from '@/lib/auth';
import { PersonalSummarySkeleton } from './personal-summary-skeleton';

const SUMMARY_CELLS = [0, 1, 2, 3, 4];
const FINDINGS = [0, 1];
const HEADER_ACTIONS = ['w-[214px]', 'w-[116px]', 'w-[158px]'];

export function CashflowAgentSkeleton() {
  const { user } = useAppUser();

  if (user?.tier === UserTier.F2) {
    return (
      <PageShellSkeleton description='w-96 max-[700px]:w-full' actions={HEADER_ACTIONS}>
        <ZGrid>
          <PersonalSummarySkeleton />
        </ZGrid>
      </PageShellSkeleton>
    );
  }
  return (
    <PageShellSkeleton description='w-[562px] max-[700px]:h-9' actions={HEADER_ACTIONS}>
      <ZGrid>
        <ZCard tint span={12}>
          <ZCardHeader
            title={
              <span className='inline-flex items-center gap-2.5'>
                <Skeleton className='size-8 rounded-[10px]' />
                <SkeletonLine className='w-40' />
              </span>
            }
            action={<Skeleton className='h-6 w-28 rounded-full' />}
          />
          <ZCardBody className='gap-5'>
            <div className='flex flex-col gap-2'>
              <SkeletonLine className='w-32' />
              <SkeletonLine className='h-[42px] w-56 max-[520px]:h-8 max-[520px]:w-48' />
              <SkeletonLine className='h-[22px] w-full max-w-[70ch]' />
            </div>
            <div className='border-z-line-soft grid grid-cols-2 gap-4 border-t pt-4 lg:grid-cols-3 xl:grid-cols-5'>
              {SUMMARY_CELLS.map((cell) => (
                <div key={cell} className='flex flex-col gap-1'>
                  <SkeletonLine className='w-28' />
                  <SkeletonLine className='h-[27px] w-32' />
                  <SkeletonLine className='h-[17px] w-24' />
                </div>
              ))}
            </div>
          </ZCardBody>
        </ZCard>
        <ZCard span={12}>
          <ZCardHeader title={<SkeletonLine className='h-[22px] w-36' />} />
          <ZCardBody>
            <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-2'>
              {FINDINGS.map((finding) => (
                <Skeleton key={finding} className='h-52 rounded-2xl max-[700px]:h-56' />
              ))}
            </div>
          </ZCardBody>
        </ZCard>
        <Skeleton variant='card' className='col-span-12 h-[275px] min-[1181px]:col-span-7' />
        <Skeleton variant='card' className='col-span-12 h-[275px] min-[1181px]:col-span-5' />
      </ZGrid>
    </PageShellSkeleton>
  );
}
