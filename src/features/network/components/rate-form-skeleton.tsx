import { Skeleton } from '@/components/ui/skeleton';
import { SKELETON_BUTTON, SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { cn } from '@/lib/utils';

const PRESETS = [0, 1, 2, 3, 4];

interface RateFormSkeletonProps {
  // Height of the example box: one line per person in it
  previewClassName: string;
}

/** Stands in for DealRateForm. */
export function RateFormSkeleton({ previewClassName }: RateFormSkeletonProps) {
  return (
    <>
      <div>
        <SkeletonLine className='w-28' />
        <Skeleton className='mt-2 h-14 rounded-xl' />
        <div className='mt-2 flex gap-1.5'>
          {PRESETS.map((preset) => (
            <Skeleton key={preset} className='h-8 flex-1 rounded-[10px] pointer-coarse:h-11' />
          ))}
        </div>
      </div>
      <Skeleton className={cn('rounded-[14px]', previewClassName)} />
      <SkeletonLine className='h-[17px] w-52' />
      <Skeleton className={cn(SKELETON_BUTTON, 'w-full')} />
    </>
  );
}
