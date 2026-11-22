import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

export default function WalletLoading() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <ZGrid>
        {/* Left: Balance Card (8-col) */}
        <ZCard span={8} className='h-[250px]'>
          <ZCardBody className='flex h-full flex-col justify-between p-6'>
            <div className='flex flex-wrap justify-between gap-5'>
              <div className='space-y-2'>
                <Skeleton className='h-3.5 w-28' />
                <div className='flex items-baseline gap-2.5'>
                  <Skeleton className='h-9 w-40' />
                  <Skeleton className='h-5 w-12' />
                </div>
                <Skeleton className='h-3 w-64' />
              </div>
              <div className='flex flex-wrap gap-3'>
                <Skeleton className='h-16 w-36 rounded-2xl' />
                <Skeleton className='h-16 w-36 rounded-2xl' />
              </div>
            </div>
            <div className='flex items-center gap-2 pt-4 border-t border-z-line-soft'>
              <Skeleton className='size-2 rounded-full' />
              <Skeleton className='h-3.5 w-48' />
            </div>
          </ZCardBody>
        </ZCard>

        {/* Right: Withdraw Form (4-col, spans next to balance & history) */}
        <ZCard span={4} className='row-span-2 h-[560px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-32' />}
            action={<Skeleton className='h-6 w-20 rounded-full' />}
          />
          <ZCardBody className='flex flex-col gap-5 p-6'>
            <div className='space-y-2'>
              <Skeleton className='h-3.5 w-24' />
              <Skeleton className='h-12 w-full rounded-xl' />
            </div>
            <div className='grid grid-cols-4 gap-2'>
              <Skeleton className='h-8 w-full rounded-lg' />
              <Skeleton className='h-8 w-full rounded-lg' />
              <Skeleton className='h-8 w-full rounded-lg' />
              <Skeleton className='h-8 w-full rounded-lg' />
            </div>
            <div className='space-y-2'>
              <Skeleton className='h-3.5 w-28' />
              <Skeleton className='h-12 w-full rounded-xl' />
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

        {/* Left Bottom: Withdrawal History (8-col) */}
        <ZCard span={8} className='h-[360px]'>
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
