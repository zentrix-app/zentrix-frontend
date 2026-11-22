import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid, zSpan } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export default function TradeDetailLoading() {
  return (
    <PageShellSkeleton hasBreadcrumb hasDescription hasActions>
      {/* Trade Summary Strip: Exact 1:1 match with TradeSummary CSS Grid & borders */}
      <ZCard>
        <div className='grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))]'>
          <div className='space-y-1.5 px-6 py-5'>
            <Skeleton className='h-3.5 w-20' />
            <Skeleton className='mt-1.5 h-6 w-28' />
          </div>
          <div className='space-y-1.5 border-l border-z-line-soft px-6 py-5'>
            <Skeleton className='h-3.5 w-20' />
            <Skeleton className='mt-1.5 h-6 w-24' />
          </div>
          <div className='space-y-1.5 border-l border-z-line-soft px-6 py-5'>
            <Skeleton className='h-3.5 w-16' />
            <Skeleton className='mt-1.5 h-6 w-28' />
          </div>
          <div className='space-y-1.5 border-l border-z-line-soft bg-z-primary-softer/20 px-6 py-5'>
            <Skeleton className='h-3.5 w-20' />
            <Skeleton className='mt-1.5 h-6 w-28' />
          </div>
        </div>
      </ZCard>

      {/* Main Grid: Money Flow Card (8-col) + Timeline (4-col) */}
      <ZGrid>
        <ZCard span={8} className='min-h-[520px]'>
          <div className='flex flex-wrap items-center justify-between gap-3 px-6 pt-5'>
            <div className='space-y-1'>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='h-3 w-48' />
            </div>
            <Skeleton className='h-8 w-36 rounded-xl' />
          </div>
          <ZCardBody className='p-6'>
            <Skeleton className='h-[420px] w-full rounded-2xl' />
          </ZCardBody>
        </ZCard>

        <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5')}>
          <ZCard className='min-h-[520px]'>
            <ZCardHeader title={<Skeleton className='h-4 w-32' />} />
            <ZCardBody className='space-y-6 p-6'>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className='flex items-start gap-3.5'>
                  <Skeleton className='size-8 shrink-0 rounded-xl' />
                  <div className='flex-1 space-y-1.5 pt-1'>
                    <Skeleton className='h-3.5 w-32' />
                    <Skeleton className='h-3 w-48' />
                  </div>
                </div>
              ))}
            </ZCardBody>
          </ZCard>
        </div>
      </ZGrid>
    </PageShellSkeleton>
  );
}
