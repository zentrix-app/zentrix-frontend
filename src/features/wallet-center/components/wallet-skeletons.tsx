import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody, ZCardHeader, type ZSpan } from '@/components/zentrix/primitives';
import { SKELETON_SEGMENTED, SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { cn } from '@/lib/utils';

const BALANCE_STATS = [0, 1, 2];
const AMOUNT_PRESETS = [0, 1, 2, 3];
const HISTORY_ROWS = [0, 1, 2, 3];

interface WalletSkeletonProps {
  span: ZSpan;
}

export function BalanceCardSkeleton({ span }: WalletSkeletonProps) {
  return (
    <ZCard tint span={span} aria-busy='true'>
      <ZCardBody className='justify-between gap-6 p-6 max-[700px]:gap-3.5 max-[700px]:p-4'>
        <div className='flex flex-wrap items-center justify-between gap-5 max-[700px]:gap-3.5'>
          <div>
            <SkeletonLine className='w-28' />
            <SkeletonLine className='mt-1.5 h-12 w-52 max-[700px]:mt-0.5 max-[700px]:h-[37px] max-[700px]:w-40' />
          </div>
          <Skeleton className='h-12 w-full rounded-[14px] min-[701px]:hidden' />
          <div className='flex flex-wrap gap-3 max-[700px]:grid max-[700px]:w-full max-[700px]:grid-cols-3 max-[700px]:gap-2.5'>
            {BALANCE_STATS.map((stat) => (
              <Skeleton
                key={stat}
                className='h-[78px] w-[140px] rounded-2xl max-[700px]:h-10 max-[700px]:w-auto max-[700px]:rounded-lg'
              />
            ))}
          </div>
        </div>
        <SkeletonLine className='h-9 w-full max-w-[420px]' />
        <div className='border-z-line-soft border-t pt-5 max-[700px]:pt-2'>
          <div className='flex flex-col gap-2.5 max-[700px]:hidden'>
            <Skeleton className='h-[104px] rounded-[14px]' />
            <Skeleton className='h-[66px] rounded-[14px]' />
          </div>
          <div className='flex h-11 flex-col justify-center min-[701px]:hidden'>
            <SkeletonLine className='w-36' />
            <SkeletonLine className='h-[18px] w-28' />
          </div>
        </div>
      </ZCardBody>
    </ZCard>
  );
}

/** Phones open the form from a button, so only wide screens show the card. */
export function WithdrawFormSkeleton({ span }: WalletSkeletonProps) {
  return (
    <ZCard span={span} aria-busy='true' className='max-[700px]:hidden'>
      <ZCardHeader
        title={<SkeletonLine className='h-[22px] w-24' />}
        action={<Skeleton className='h-6 w-24 rounded-full' />}
      />
      <ZCardBody className='gap-[18px]'>
        <div>
          <SkeletonLine className='mb-2 w-20' />
          <Skeleton className='h-16 rounded-xl' />
          <div className='mt-2.5 flex gap-1.5'>
            {AMOUNT_PRESETS.map((preset) => (
              <Skeleton key={preset} className='h-8 flex-1 rounded-[10px]' />
            ))}
          </div>
          <SkeletonLine className='mt-2 h-[18px] w-48' />
        </div>
        <Skeleton className='h-[148px] rounded-[14px]' />
        <SkeletonLine className='h-16 w-full' />
        <Skeleton className='mt-auto h-12 rounded-[14px]' />
      </ZCardBody>
    </ZCard>
  );
}

export function WalletTabsSkeleton() {
  return <Skeleton className={cn(SKELETON_SEGMENTED, 'col-span-12 min-[701px]:hidden')} />;
}

export function WithdrawalHistorySkeleton({ span }: WalletSkeletonProps) {
  return (
    <ZCard span={span} aria-busy='true'>
      <ZCardHeader
        title={<SkeletonLine className='h-[22px] w-28' />}
        action={<Skeleton className={cn(SKELETON_SEGMENTED, 'w-[262px]')} />}
      />
      <div className='mt-3'>
        <div className='border-z-line h-[39px] border-b max-[700px]:hidden' />
        {HISTORY_ROWS.map((row) => (
          <div
            key={row}
            className='border-z-line-soft flex h-[53px] items-center justify-between gap-6 border-b px-6 last:border-b-0 max-[700px]:h-[113px] max-[700px]:px-4'
          >
            <SkeletonLine className='w-28' />
            <SkeletonLine className='w-28 max-[700px]:hidden' />
            <SkeletonLine className='w-20 max-[700px]:hidden' />
            <Skeleton className='h-6 w-28 rounded-full' />
            <SkeletonLine className='w-24 max-[700px]:hidden' />
          </div>
        ))}
      </div>
    </ZCard>
  );
}
