import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

export default function OverviewLoading() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <ZGrid>
        {/* Top Row: Commission (8-col) + Wallet (4-col) */}
        <ZCard span={8} className='h-[238px]'>
          <ZCardBody className='flex h-full flex-col justify-between p-6'>
            <div className='flex items-start justify-between'>
              <div className='space-y-2'>
                <Skeleton className='h-3.5 w-32' />
                <div className='flex items-baseline gap-3'>
                  <Skeleton className='h-9 w-44' />
                  <Skeleton className='h-5 w-12' />
                  <Skeleton className='h-6 w-24 rounded-full' />
                </div>
              </div>
              <Skeleton className='h-8 w-28 rounded-lg' />
            </div>
            <div className='flex items-end justify-between pt-4'>
              <Skeleton className='h-24 w-full rounded-xl' />
            </div>
          </ZCardBody>
        </ZCard>

        <ZCard span={4} className='h-[238px]'>
          <ZCardBody className='flex h-full flex-col justify-between p-6'>
            <div className='space-y-2'>
              <Skeleton className='h-3.5 w-28' />
              <Skeleton className='h-9 w-36' />
            </div>
            <div className='space-y-3 pt-2'>
              <div className='flex justify-between'>
                <Skeleton className='h-4 w-20' />
                <Skeleton className='h-4 w-24' />
              </div>
              <div className='flex justify-between'>
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-4 w-20' />
              </div>
              <Skeleton className='h-9 w-full rounded-xl' />
            </div>
          </ZCardBody>
        </ZCard>

        {/* 4 StatCards: 3-col each */}
        {Array.from({ length: 4 }).map((_, i) => (
          <ZCard key={i} span={3} className='h-[148px]'>
            <ZCardBody className='flex h-full flex-col justify-between p-5'>
              <div className='flex items-center justify-between'>
                <Skeleton className='h-3.5 w-24' />
                <Skeleton className='size-7 rounded-lg' />
              </div>
              <div className='space-y-1.5'>
                <div className='flex items-baseline gap-2'>
                  <Skeleton className='h-7 w-28' />
                  <Skeleton className='h-4 w-8' />
                </div>
                <div className='flex items-center gap-2'>
                  <Skeleton className='h-4 w-14' />
                  <Skeleton className='h-3 w-20' />
                </div>
              </div>
            </ZCardBody>
          </ZCard>
        ))}

        {/* Mid Row: Split (7-col) + Action Items (5-col) */}
        <ZCard span={7} className='h-[340px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-40' />}
            action={<Skeleton className='h-7 w-20 rounded-md' />}
          />
          <ZCardBody className='space-y-4 p-5'>
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
          </ZCardBody>
        </ZCard>

        <ZCard span={5} className='h-[340px]'>
          <ZCardHeader title={<Skeleton className='h-5 w-32' />} />
          <ZCardBody className='space-y-3 p-5'>
            <Skeleton className='h-14 w-full rounded-xl' />
            <Skeleton className='h-14 w-full rounded-xl' />
            <Skeleton className='h-14 w-full rounded-xl' />
          </ZCardBody>
        </ZCard>

        {/* Bottom Row: Top Agents (8-col) + Activity Feed (4-col) */}
        <ZCard span={8} className='h-[360px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-44' />}
            action={<Skeleton className='h-7 w-24 rounded-md' />}
          />
          <ZCardBody className='space-y-3 p-5'>
            <Skeleton className='h-10 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
          </ZCardBody>
        </ZCard>

        <ZCard span={4} className='h-[360px]'>
          <ZCardHeader title={<Skeleton className='h-5 w-36' />} />
          <ZCardBody className='space-y-3 p-5'>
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
