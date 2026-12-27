import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZGrid,
  zHiddenWhenStacked
} from '@/components/zentrix/primitives';
import { SKELETON_SEGMENTED, SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { cn } from '@/lib/utils';
import { NetworkStatsSkeleton } from './network-stats-skeleton';
import { NetworkTreeSkeleton } from './network-tree-skeleton';
import { RateFormSkeleton } from './rate-form-skeleton';

const SPLIT_LINES = [0, 1, 2, 3];

/** The F0's network page: figures, tree and the detail of the first agent. */
export function NetworkPageSkeleton() {
  return (
    <PageShellSkeleton actions={['w-11 min-[701px]:w-[167px]']}>
      <NetworkStatsSkeleton />
      <ZGrid>
        <ZCard span={8}>
          <ZCardHeader
            title={<SkeletonLine className='w-20' />}
            action={<Skeleton className={cn(SKELETON_SEGMENTED, 'w-[173px]')} />}
          />
          <ZCardBody className='pt-5 max-[700px]:pt-3'>
            <NetworkTreeSkeleton />
          </ZCardBody>
        </ZCard>
        <ZCard span={4} className={cn(zHiddenWhenStacked, 'self-start')}>
          <ZCardBody className='gap-[18px] p-6'>
            <div className='flex items-center gap-3.5'>
              <Skeleton variant='circle' className='size-12 shrink-0' />
              <div>
                <SkeletonLine className='h-[26px] w-28' />
                <SkeletonLine className='h-[17px] w-44' />
              </div>
            </div>
            <div className='flex flex-col gap-2'>
              {SPLIT_LINES.map((line) => (
                <SkeletonLine key={line} className='w-full' />
              ))}
            </div>
            <div className='bg-z-line-soft h-px' />
            <RateFormSkeleton previewClassName='h-[155px]' />
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
