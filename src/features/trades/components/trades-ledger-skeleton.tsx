'use client';

import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody, ZCardHeader } from '@/components/zentrix/primitives';
import { SKELETON_SEGMENTED, SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { UserTier, useAppUser } from '@/lib/auth';
import { cn } from '@/lib/utils';

const ROWS = [0, 1, 2, 3, 4, 5, 6, 7];
const FIGURES = [0, 1];

interface SkeletonPartProps {
  // An F2 has no split and no trader on each trade
  isTrader: boolean;
}

function EarningsSkeleton({ isTrader }: SkeletonPartProps) {
  return (
    <ZCard>
      <ZCardHeader
        title={<SkeletonLine className='h-[22px] w-28' />}
        action={<Skeleton className={cn(SKELETON_SEGMENTED, 'w-80')} />}
      />
      <ZCardBody>
        <div className={cn('grid gap-6 max-[700px]:gap-4', !isTrader && 'min-[900px]:grid-cols-2')}>
          <div className='flex min-w-0 flex-col gap-4'>
            <div>
              <SkeletonLine className='w-60' />
              <SkeletonLine className='mt-1 h-12 w-52 max-[700px]:h-[37px] max-[700px]:w-40' />
            </div>
            <div className='border-z-line-soft grid auto-cols-fr grid-flow-col gap-3 border-t pt-4'>
              {FIGURES.map((figure) => (
                <div key={figure}>
                  <SkeletonLine className='h-[18px] w-20' />
                  <SkeletonLine className='mt-0.5 h-6 w-24' />
                </div>
              ))}
            </div>
            {isTrader && <SkeletonLine className='w-56' />}
          </div>
          {!isTrader && <Skeleton className='h-[149px] rounded-2xl max-[700px]:h-[159px]' />}
        </div>
      </ZCardBody>
    </ZCard>
  );
}

function PhoneRows({ isTrader }: SkeletonPartProps) {
  return (
    <ul className='divide-z-line-soft m-0 list-none divide-y p-0 min-[701px]:hidden'>
      {ROWS.map((row) => (
        <li key={row} className='flex items-center gap-3 px-4 py-3.5'>
          <div className='min-w-0 flex-1'>
            <SkeletonLine className='h-[22px] w-20' />
            {!isTrader && <SkeletonLine className='mt-0.5 w-32' />}
            <SkeletonLine className='mt-0.5 h-[18px] w-28' />
            <Skeleton className='mt-1.5 h-6 w-24 rounded-full' />
          </div>
          <div className='flex flex-col items-end'>
            <SkeletonLine className='h-6 w-20' />
            {!isTrader && <SkeletonLine className='h-[18px] w-24' />}
            <SkeletonLine className='mt-0.5 h-[18px] w-12' />
          </div>
        </li>
      ))}
    </ul>
  );
}

function WideRows({ isTrader }: SkeletonPartProps) {
  return (
    <div className='max-[700px]:hidden'>
      <div className='border-z-line h-[39px] border-b' />
      {ROWS.map((row) => (
        <div
          key={row}
          className={cn(
            'border-z-line-soft flex items-center justify-between gap-6 border-b px-6 last:border-b-0',
            isTrader ? 'h-[53px]' : 'h-[68px]'
          )}
        >
          <SkeletonLine className='w-20' />
          {!isTrader && <SkeletonLine className='w-28' />}
          <SkeletonLine className='w-16' />
          <SkeletonLine className='w-12' />
          <SkeletonLine className='w-24' />
          <Skeleton className='h-6 w-24 rounded-full' />
          <SkeletonLine className='w-32' />
        </div>
      ))}
    </div>
  );
}

export function TradesLedgerSkeleton() {
  const { user } = useAppUser();
  const isTrader = user?.tier === UserTier.F2;

  return (
    <PageShellSkeleton hasEyebrow={false}>
      <EarningsSkeleton isTrader={isTrader} />
      <ZCard>
        <ZCardHeader
          title={<SkeletonLine className='h-[22px] w-20' />}
          action={
            <div className='flex gap-2'>
              <Skeleton className='h-8 w-[150px] rounded-[10px] pointer-coarse:h-11' />
              <Skeleton className='h-8 w-28 rounded-[10px] pointer-coarse:h-11' />
            </div>
          }
        />
        <div className='border-z-line-soft flex items-center gap-2.5 border-b px-6 pt-3 pb-4 max-[700px]:flex-col max-[700px]:items-stretch max-[700px]:px-4 max-[700px]:pb-2.5'>
          <Skeleton className={cn(SKELETON_SEGMENTED, 'w-36 max-[700px]:w-full')} />
          <Skeleton className='h-10 flex-1 rounded-xl max-[700px]:h-11 max-[700px]:flex-none' />
        </div>
        <div className='border-z-line-soft bg-z-sunken flex min-h-10 items-center border-b px-6 max-[700px]:px-4'>
          <SkeletonLine className='h-[18px] w-52' />
        </div>
        <PhoneRows isTrader={isTrader} />
        <WideRows isTrader={isTrader} />
      </ZCard>
    </PageShellSkeleton>
  );
}
