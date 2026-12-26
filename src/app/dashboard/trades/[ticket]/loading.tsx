import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid, zSpan } from '@/components/zentrix/primitives';
import {
  SKELETON_SEGMENTED,
  SkeletonLine,
  StatStripSkeleton
} from '@/components/zentrix/skeleton-parts';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const SUMMARY_CELLS = 4;
const TIMELINE_STEPS = [0, 1];

export default function TradeDetailLoading() {
  return (
    <PageShellSkeleton
      hasBreadcrumb
      description='w-[350px]'
      actions={['w-[115px]', 'w-11 min-[701px]:w-[152px]', 'w-[126px]']}
    >
      <StatStripSkeleton
        cells={SUMMARY_CELLS}
        gridClassName='grid-cols-[repeat(auto-fit,minmax(180px,1fr))] max-[700px]:grid-cols-2'
        cellClassName='py-5'
      />
      <ZGrid>
        <ZCard span={8}>
          <div className='flex flex-wrap items-center justify-between gap-3 px-6 pt-5 max-[700px]:px-4 max-[700px]:pt-4'>
            <div>
              <SkeletonLine className='h-[22px] w-32' />
              <SkeletonLine className='mt-0.5 h-[17px] w-48' />
            </div>
            <Skeleton className={cn(SKELETON_SEGMENTED, 'w-36')} />
          </div>
          <ZCardBody className='pt-5'>
            <Skeleton className='h-[475px] w-full rounded-2xl max-[700px]:h-[376px]' />
          </ZCardBody>
        </ZCard>

        <ZCard className={cn(zSpan(4), 'self-start')}>
          <ZCardHeader title={<SkeletonLine className='h-[22px] w-32' />} />
          <ZCardBody className='gap-5'>
            {TIMELINE_STEPS.map((step) => (
              <div key={step} className='flex items-start gap-3.5'>
                <Skeleton variant='circle' className='size-8 shrink-0' />
                <div className='pt-1'>
                  <SkeletonLine className='w-32' />
                  <SkeletonLine className='h-[34px] w-44' />
                </div>
              </div>
            ))}
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
