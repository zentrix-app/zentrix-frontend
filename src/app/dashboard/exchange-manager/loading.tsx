import React from 'react';
import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';

export default function ExchangeManagerLoading() {
  return (
    <PageShellSkeleton hasEyebrow={false} description='w-80 max-[700px]:h-9' actions={['w-32']}>
      {/* Main Workspace Skeleton */}
      <div className='flex-1 w-full min-h-[500px] h-[calc(100vh-220px)] rounded-[20px] border border-z-line-soft bg-z-surface p-4 grid grid-cols-1 md:grid-cols-12 gap-5'>
        {/* Left Tree Directory Skeleton */}
        <div className='md:col-span-5 flex flex-col gap-3 md:p-3 md:border-r border-z-line-soft'>
          <div className='flex items-center justify-between pb-2'>
            <Skeleton className='h-6 w-36' />
            <Skeleton className='h-6 w-16 rounded-md' />
          </div>
          <Skeleton className='h-10 w-full rounded-xl' />
          <div className='space-y-2 mt-2'>
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
          </div>
        </div>

        {/* Right Details/Table Skeleton */}
        <div className='max-md:hidden md:col-span-7 flex flex-col gap-4 p-3'>
          <div className='flex items-center justify-between'>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-8 w-24 rounded-lg' />
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <Skeleton className='h-24 w-full rounded-2xl' />
            <Skeleton className='h-24 w-full rounded-2xl' />
          </div>
          <Skeleton className='h-48 w-full rounded-2xl mt-2' />
        </div>
      </div>
    </PageShellSkeleton>
  );
}
