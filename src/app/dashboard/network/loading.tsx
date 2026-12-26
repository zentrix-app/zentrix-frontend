import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZGrid,
  zHiddenWhenStacked
} from '@/components/zentrix/primitives';
import {
  SKELETON_BUTTON,
  SKELETON_SEGMENTED,
  SkeletonLine,
  StatStripSkeleton
} from '@/components/zentrix/skeleton-parts';
import { NetworkTreeSkeleton } from '@/features/network/components/network-tree-skeleton';
import { NETWORK_STATS_GRID } from '@/features/network/constants';
import { cn } from '@/lib/utils';

const STAT_COUNT = 5;
const DETAIL_TILES = [0, 1, 2, 3];
const PRESETS = [0, 1, 2, 3, 4];

export default function NetworkLoading() {
  return (
    <PageShellSkeleton actions={['w-11 min-[701px]:w-[167px]', 'w-[75px] min-[701px]:w-[131px]']}>
      <StatStripSkeleton
        cells={STAT_COUNT}
        gridClassName={NETWORK_STATS_GRID}
        cellClassName='py-[18px]'
      />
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
                <SkeletonLine className='w-36' />
                <SkeletonLine className='w-44' />
              </div>
            </div>
            <div className='grid grid-cols-2 gap-2.5'>
              {DETAIL_TILES.map((tile) => (
                <Skeleton key={tile} className='h-[66px] rounded-[14px]' />
              ))}
            </div>
            <div className='bg-z-line-soft h-px' />
            <SkeletonLine className='w-24' />
            <Skeleton className='h-14 rounded-xl' />
            <div className='flex gap-1.5'>
              {PRESETS.map((preset) => (
                <Skeleton key={preset} className='h-8 flex-1 rounded-[10px]' />
              ))}
            </div>
            <Skeleton className='h-[116px] rounded-[14px]' />
            <Skeleton className={cn(SKELETON_BUTTON, 'ml-auto w-40')} />
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
