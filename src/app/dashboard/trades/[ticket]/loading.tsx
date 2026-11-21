import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid, zSpan } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function TradeDetailLoading() {
  return (
    <PageShellSkeleton hasBreadcrumb hasDescription hasActions>
      <div className='flex flex-col gap-5'>
        {/* Trade Summary Strip */}
        <ZCard className='h-[108px]'>
          <ZCardBody className='flex h-full items-center justify-between p-5'>
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className='space-y-1.5 flex-1 pr-4 border-r border-z-line-soft last:border-0 last:pr-0'
              >
                <Skeleton className='h-3.5 w-20' />
                <Skeleton className='h-7 w-32' />
              </div>
            ))}
          </ZCardBody>
        </ZCard>

        {/* Money Flow Diagram & Details (8-col) + Timeline (4-col) */}
        <ZGrid>
          <ZCard span={8} className='h-[480px]'>
            <ZCardHeader
              title={<Skeleton className='h-5 w-44' />}
              action={<Skeleton className='h-7 w-28 rounded-md' />}
            />
            <ZCardBody className='flex flex-col justify-between p-6'>
              <Skeleton className='h-48 w-full rounded-2xl' />
              <div className='space-y-2.5 pt-4'>
                <Skeleton className='h-10 w-full rounded-lg' />
                <Skeleton className='h-10 w-full rounded-lg' />
                <Skeleton className='h-10 w-full rounded-lg' />
              </div>
            </ZCardBody>
          </ZCard>

          <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5')}>
            <ZCard className='h-[340px]'>
              <ZCardHeader title={<Skeleton className='h-5 w-36' />} />
              <ZCardBody className='space-y-4 p-5'>
                <Skeleton className='h-12 w-full rounded-xl' />
                <Skeleton className='h-12 w-full rounded-xl' />
                <Skeleton className='h-12 w-full rounded-xl' />
                <Skeleton className='h-12 w-full rounded-xl' />
              </ZCardBody>
            </ZCard>
            <ZCard className='h-[120px]'>
              <ZCardBody className='flex items-center gap-3 p-5'>
                <Skeleton className='size-10 rounded-xl' />
                <div className='space-y-1.5 flex-1'>
                  <Skeleton className='h-4 w-32' />
                  <Skeleton className='h-3 w-48' />
                </div>
              </ZCardBody>
            </ZCard>
          </div>
        </ZGrid>
      </div>
    </PageShellSkeleton>
  );
}
