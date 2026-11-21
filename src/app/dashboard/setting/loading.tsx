import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

export default function SettingLoading() {
  return (
    <PageShellSkeleton hasEyebrow hasActions={false}>
      <ZGrid>
        {/* Left Column: Balance Ledger (8-col) */}
        <ZCard span={8} className='h-[540px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-44' />}
            action={<Skeleton className='h-7 w-28 rounded-md' />}
          />
          <ZCardBody className='space-y-4 p-5'>
            <div className='flex items-center justify-between pb-3 border-b border-z-line-soft'>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='h-4 w-24' />
            </div>
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className='flex items-center justify-between rounded-xl border border-z-line-soft bg-z-surface2/30 p-3.5'
              >
                <div className='space-y-1.5'>
                  <Skeleton className='h-4 w-36' />
                  <Skeleton className='h-3 w-28' />
                </div>
                <Skeleton className='h-6 w-20' />
              </div>
            ))}
          </ZCardBody>
        </ZCard>

        {/* Right Column: Payout Wallet + Account + Notification link (4-col) */}
        <div className='col-span-12 flex min-w-0 flex-col gap-5 min-[1181px]:col-span-4'>
          {/* Payout Wallet Card */}
          <ZCard className='h-[210px]'>
            <ZCardHeader
              title={<Skeleton className='h-5 w-32' />}
              action={<Skeleton className='h-6 w-20 rounded-full' />}
            />
            <ZCardBody className='space-y-4 p-5'>
              <Skeleton className='h-12 w-full rounded-xl' />
              <div className='flex justify-between items-center pt-2'>
                <Skeleton className='h-3.5 w-24' />
                <Skeleton className='h-8 w-24 rounded-lg' />
              </div>
            </ZCardBody>
          </ZCard>

          {/* Account Profile Card */}
          <ZCard className='h-[260px]'>
            <ZCardHeader title={<Skeleton className='h-5 w-28' />} />
            <ZCardBody className='space-y-3.5 p-5'>
              <div className='flex items-center gap-3'>
                <Skeleton className='size-11 rounded-xl' />
                <div className='space-y-1.5 flex-1'>
                  <Skeleton className='h-4 w-32' />
                  <Skeleton className='h-3 w-44' />
                </div>
              </div>
              <div className='space-y-2 pt-2 border-t border-z-line-soft'>
                <div className='flex justify-between'>
                  <Skeleton className='h-3.5 w-20' />
                  <Skeleton className='h-3.5 w-24' />
                </div>
                <div className='flex justify-between'>
                  <Skeleton className='h-3.5 w-24' />
                  <Skeleton className='h-3.5 w-20' />
                </div>
              </div>
            </ZCardBody>
          </ZCard>

          {/* Notifications Quick Link */}
          <ZCard className='h-[68px]'>
            <ZCardBody className='flex h-full items-center justify-between px-5 py-3'>
              <div className='flex items-center gap-3'>
                <Skeleton className='size-9 rounded-xl' />
                <div className='space-y-1'>
                  <Skeleton className='h-3.5 w-28' />
                  <Skeleton className='h-3 w-40' />
                </div>
              </div>
              <Skeleton className='size-5 rounded-md' />
            </ZCardBody>
          </ZCard>
        </div>
      </ZGrid>
    </PageShellSkeleton>
  );
}
