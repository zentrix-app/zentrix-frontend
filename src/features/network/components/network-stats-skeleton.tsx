import { SkeletonLine, StatStripSkeleton } from '@/components/zentrix/skeleton-parts';
import { NETWORK_PERIOD_CELL, NETWORK_PERIOD_GRID, NETWORK_PERIOD_HEADER } from '../constants';

const STAT_COUNT = 5;

export function NetworkStatsSkeleton() {
  return (
    <StatStripSkeleton
      cells={STAT_COUNT}
      gridClassName={NETWORK_PERIOD_GRID}
      cellClassName={NETWORK_PERIOD_CELL}
      header={
        <div className={NETWORK_PERIOD_HEADER}>
          <SkeletonLine className='h-[18px] w-24' />
        </div>
      }
    />
  );
}
