import { Skeleton } from '@/components/ui/skeleton';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';

const MEMBER_ROWS = [0, 1, 2, 3, 4, 5];

/** The search row and the tree, also shown while the tree itself is downloading. */
export function NetworkTreeSkeleton() {
  return (
    <div aria-busy='true'>
      <div className='flex flex-wrap items-center gap-2.5'>
        <Skeleton className='h-10 min-w-0 flex-[1_1_240px] rounded-xl' />
        <Skeleton className='h-6 w-[200px] rounded-full' />
        <Skeleton className='ml-auto h-8 w-[92px] rounded-[10px] pointer-coarse:h-11' />
      </div>
      <div className='mt-4 flex flex-col gap-0.5 py-0.5'>
        <Skeleton className='h-14 w-full rounded-xl' />
        {MEMBER_ROWS.map((row) => (
          <div key={row} className='flex h-[52px] items-center gap-2.5 pr-3 pl-9'>
            <Skeleton variant='circle' className='size-7 shrink-0' />
            <SkeletonLine className='w-32' />
            <SkeletonLine className='ml-auto w-12' />
          </div>
        ))}
      </div>
    </div>
  );
}
