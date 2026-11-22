import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

export default function NetworkLoading() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <div className='flex flex-col gap-5'>
        {/* Network Stats Strip */}
        <ZCard className='h-[92px]'>
          <div className='grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] h-full items-center'>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className='px-6 py-[18px] border-z-line-soft border-l first:border-l-0 space-y-1.5'
              >
                <Skeleton className='h-3 w-20' />
                <Skeleton className='h-6 w-24' />
              </div>
            ))}
          </div>
        </ZCard>

        {/* Main Network Tree (8-col) + Detail Panel (4-col) */}
        <ZGrid>
          <ZCard span={8} className='h-[540px]'>
            <ZCardHeader
              title={<Skeleton className='h-5 w-40' />}
              action={<Skeleton className='h-8 w-44 rounded-xl' />}
            />
            <ZCardBody className='flex flex-col justify-between p-6'>
              <Skeleton className='h-72 w-full rounded-2xl' />
              <div className='space-y-3 pt-4 border-t border-z-line-soft'>
                <div className='flex items-center justify-between'>
                  <Skeleton className='h-4 w-32' />
                  <Skeleton className='h-4 w-24' />
                </div>
                <Skeleton className='h-10 w-full rounded-xl' />
              </div>
            </ZCardBody>
          </ZCard>

          <ZCard span={4} className='h-[540px]'>
            <ZCardHeader title={<Skeleton className='h-5 w-32' />} />
            <ZCardBody className='flex flex-col justify-between p-6'>
              <div className='space-y-4'>
                <div className='flex items-center gap-3'>
                  <Skeleton className='size-12 rounded-2xl' />
                  <div className='space-y-1.5 flex-1'>
                    <Skeleton className='h-4 w-32' />
                    <Skeleton className='h-3 w-24' />
                  </div>
                </div>
                <Skeleton className='h-24 w-full rounded-xl' />
                <Skeleton className='h-20 w-full rounded-xl' />
              </div>
              <Skeleton className='h-11 w-full rounded-xl' />
            </ZCardBody>
          </ZCard>
        </ZGrid>
      </div>
    </PageShellSkeleton>
  );
}
