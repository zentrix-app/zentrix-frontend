import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

export default function NotificationsLoading() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <ZGrid>
        {/* Left Column: Notification Feed (8-col) */}
        <ZCard span={8} className='h-[620px]'>
          <div className='flex items-center justify-between px-6 pt-5 pb-3 border-b border-z-line-soft'>
            <Skeleton className='h-9 w-72 rounded-xl' />
            <Skeleton className='h-4 w-16' />
          </div>
          <ZCardBody className='space-y-3 p-5'>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className='flex items-center gap-4 rounded-xl border border-z-line-soft bg-z-surface2/30 p-4'
              >
                <Skeleton className='size-10 rounded-xl' />
                <div className='space-y-1.5 flex-1'>
                  <div className='flex items-center justify-between'>
                    <Skeleton className='h-4 w-40' />
                    <Skeleton className='h-3 w-16' />
                  </div>
                  <Skeleton className='h-3.5 w-4/5' />
                </div>
              </div>
            ))}
          </ZCardBody>
        </ZCard>

        {/* Right Column: Channels Card (4-col) + Tip */}
        <div className='col-span-12 flex flex-col gap-5 min-[1181px]:col-span-4'>
          <ZCard className='h-[280px]'>
            <ZCardHeader title={<Skeleton className='h-5 w-36' />} />
            <ZCardBody className='space-y-4 p-5'>
              <Skeleton className='h-14 w-full rounded-xl' />
              <Skeleton className='h-14 w-full rounded-xl' />
              <Skeleton className='h-14 w-full rounded-xl' />
            </ZCardBody>
          </ZCard>

          <ZCard className='h-[84px]'>
            <ZCardBody className='flex items-center gap-3 p-4'>
              <Skeleton className='size-5 rounded-full' />
              <div className='space-y-1 flex-1'>
                <Skeleton className='h-3.5 w-full' />
                <Skeleton className='h-3.5 w-3/4' />
              </div>
            </ZCardBody>
          </ZCard>
        </div>
      </ZGrid>
    </PageShellSkeleton>
  );
}
