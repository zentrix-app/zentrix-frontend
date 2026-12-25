import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

export default function WalletLoading() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <ZGrid>
        {/* Top Left: Balance + Wallet + Auto-Withdraw Hub (7-col) */}
        <ZCard span={7}>
          <ZCardBody className='flex h-full flex-col justify-between gap-6 p-6'>
            <div className='flex flex-wrap items-center justify-between gap-5'>
              <div className='space-y-2'>
                <Skeleton className='h-3.5 w-28' />
                <div className='flex items-baseline gap-2.5'>
                  <Skeleton className='h-9 w-40' />
                  <Skeleton className='h-5 w-12' />
                </div>
              </div>
              <div className='flex flex-wrap gap-3'>
                <Skeleton className='h-16 w-36 rounded-2xl' />
                <Skeleton className='h-16 w-36 rounded-2xl' />
                <Skeleton className='h-16 w-36 rounded-2xl' />
              </div>
            </div>
            <div className='border-z-line-soft grid grid-cols-1 gap-3 border-t pt-5 md:grid-cols-2'>
              <Skeleton className='h-20 w-full rounded-[14px]' />
              <Skeleton className='h-20 w-full rounded-[14px]' />
            </div>
          </ZCardBody>
        </ZCard>

        {/* Top Right: Quick Withdraw Form (5-col) */}
        <ZCard span={5}>
          <ZCardHeader
            title={<Skeleton className='h-5 w-32' />}
            action={<Skeleton className='h-6 w-20 rounded-full' />}
          />
          <ZCardBody className='flex flex-col gap-5 p-6'>
            <div className='space-y-2'>
              <Skeleton className='h-3.5 w-24' />
              <Skeleton className='h-16 w-full rounded-xl' />
            </div>
            <div className='grid grid-cols-4 gap-2'>
              <Skeleton className='h-8 w-full rounded-lg' />
              <Skeleton className='h-8 w-full rounded-lg' />
              <Skeleton className='h-8 w-full rounded-lg' />
              <Skeleton className='h-8 w-full rounded-lg' />
            </div>
            <div className='space-y-3 pt-3 border-t border-z-line-soft'>
              <div className='flex justify-between'>
                <Skeleton className='h-3.5 w-20' />
                <Skeleton className='h-3.5 w-24' />
              </div>
              <div className='flex justify-between'>
                <Skeleton className='h-3.5 w-24' />
                <Skeleton className='h-3.5 w-20' />
              </div>
            </div>
            <Skeleton className='mt-auto h-12 w-full rounded-xl' />
          </ZCardBody>
        </ZCard>

        {/* Bottom: Withdrawal History (12-col full-width) */}
        <ZCard span={12} className='h-[320px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-40' />}
            action={<Skeleton className='h-8 w-48 rounded-xl' />}
          />
          <ZCardBody className='space-y-3 p-5'>
            <Skeleton className='h-10 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
