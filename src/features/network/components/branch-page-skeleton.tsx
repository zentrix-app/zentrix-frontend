import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { SkeletonLine, StatStripSkeleton } from '@/components/zentrix/skeleton-parts';
import { BRANCH_STATS_CELL, BRANCH_STATS_FOOTER, BRANCH_STATS_GRID } from '../constants';
import { RateFormSkeleton } from './rate-form-skeleton';

const STAT_COUNT = 3;
const TRADERS = [0, 1, 2];

/** The F1's branch page: figures, the list of traders and the rate form. */
export function BranchPageSkeleton() {
  return (
    <PageShellSkeleton actions={['w-11 min-[701px]:w-[167px]']}>
      <StatStripSkeleton
        cells={STAT_COUNT}
        gridClassName={BRANCH_STATS_GRID}
        cellClassName={BRANCH_STATS_CELL}
        footer={
          <div className={BRANCH_STATS_FOOTER}>
            <SkeletonLine className='h-[17px] w-72' />
          </div>
        }
      />
      <ZGrid>
        <ZCard span={8} className='self-start'>
          <ZCardHeader title={<SkeletonLine className='h-[23px] w-36' />} />
          <ZCardBody className='pt-3'>
            <div className='border-z-line -mx-6 h-[39px] border-b max-[700px]:-mx-4' />
            {TRADERS.map((trader) => (
              <div key={trader} className='flex h-[57px] items-center gap-2.5'>
                <Skeleton variant='circle' className='size-7 shrink-0' />
                <SkeletonLine className='w-32' />
                <SkeletonLine className='ml-auto w-14' />
                <SkeletonLine className='w-14' />
              </div>
            ))}
          </ZCardBody>
        </ZCard>
        <ZCard span={4} className='self-start'>
          <ZCardBody className='gap-[18px] p-6 max-[700px]:p-4'>
            <div className='border-z-line-soft border-b pb-4'>
              <SkeletonLine className='w-full' />
            </div>
            <RateFormSkeleton previewClassName='h-[116px]' />
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
