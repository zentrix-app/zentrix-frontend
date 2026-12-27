'use client';

import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardHeader } from '@/components/zentrix/primitives';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { UserTier, useAppUser } from '@/lib/auth';

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7];
const FILTERS = [0, 1, 2];

/** Traders have no link to the network and no trader line on each trade. */
export function TradesLedgerSkeleton() {
  const { user } = useAppUser();
  const showTrader = user?.tier !== UserTier.F2;

  return (
    <PageShellSkeleton
      hasEyebrow={false}
      description='w-80 max-[700px]:h-9'
      actions={showTrader ? ['w-[161px]'] : undefined}
    >
      <ZCard>
        <ZCardHeader
          title={
            <span className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
              <SkeletonLine className='h-[22px] w-20' />
              <SkeletonLine className='h-[18px] w-64' />
            </span>
          }
          action={
            <div className='flex gap-2'>
              <Skeleton className='h-8 w-[150px] rounded-[10px] pointer-coarse:h-11' />
              <Skeleton className='h-8 w-28 rounded-[10px] pointer-coarse:h-11' />
            </div>
          }
        />
        <div className='border-z-line-soft flex items-center gap-2.5 border-b px-6 pt-3 pb-4 max-[700px]:px-4 max-[700px]:py-2.5'>
          <Skeleton className='h-10 min-w-0 flex-1 rounded-xl max-[700px]:h-11' />
          <Skeleton className='h-11 w-[86px] rounded-xl min-[701px]:hidden' />
          {FILTERS.map((filter) => (
            <Skeleton key={filter} className='h-10 w-36 rounded-xl max-[700px]:hidden' />
          ))}
        </div>
        <div className='border-z-line-soft bg-z-sunken flex min-h-10 items-center border-b px-6 max-[700px]:px-4'>
          <SkeletonLine className='h-[18px] w-52' />
        </div>
        <ul className='divide-z-line-soft m-0 list-none divide-y p-0 min-[701px]:hidden'>
          {ROWS.map((row) => (
            <li key={row} className='flex items-center gap-3 px-4 py-3.5'>
              <div className='min-w-0 flex-1'>
                <SkeletonLine className='h-[22px] w-20' />
                {showTrader && <SkeletonLine className='mt-1.5 w-40' />}
                <SkeletonLine className='mt-1 h-[18px] w-28' />
                <SkeletonLine className='mt-0.5 h-[18px] w-36' />
              </div>
              <div className='flex flex-col items-end'>
                <SkeletonLine className='h-6 w-20' />
                <SkeletonLine className='mt-1 h-[18px] w-12' />
              </div>
            </li>
          ))}
        </ul>
        <div className='max-[700px]:hidden'>
          <div className='border-z-line h-[39px] border-b' />
          {ROWS.map((row) => (
            <div
              key={row}
              className='border-z-line-soft flex h-[61px] items-center justify-between gap-6 border-b px-6 last:border-b-0'
            >
              <SkeletonLine className='w-24' />
              {showTrader && <SkeletonLine className='w-36' />}
              <SkeletonLine className='w-28' />
              <SkeletonLine className='w-20' />
              <SkeletonLine className='w-14' />
              <SkeletonLine className='w-24' />
              <Skeleton className='h-8 w-24 rounded-[10px]' />
            </div>
          ))}
        </div>
      </ZCard>
    </PageShellSkeleton>
  );
}
