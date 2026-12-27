import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { Skeleton } from '@/components/ui/skeleton';

const MONEY_ROWS = [0, 1, 2];
const TIMELINE_STEPS = [0, 1, 2];

export default function TradeDetailLoading() {
  return (
    <PageShellSkeleton
      hasEyebrow={false}
      description='w-[350px]'
      actions={['w-[115px]', 'w-[126px]']}
    >
      <ZGrid>
        <ZCard span={8} className='self-start'>
          <ZCardBody className='gap-4 pt-5 max-[700px]:gap-3 max-[700px]:pt-4'>
            <div>
              <SkeletonLine className='w-20' />
              <SkeletonLine className='mt-1 h-12 w-40 max-[700px]:h-[37px]' />
            </div>
            <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
              {MONEY_ROWS.map((row) => (
                <div
                  key={row}
                  className='border-z-line-soft flex h-10 items-center justify-between gap-3 border-t first:border-t-0'
                >
                  <SkeletonLine className='w-40' />
                  <SkeletonLine className='w-16' />
                </div>
              ))}
            </div>
          </ZCardBody>
        </ZCard>

        <ZCard span={4} className='self-start'>
          <ZCardHeader title={<SkeletonLine className='h-[22px] w-24' />} />
          <ZCardBody className='gap-5'>
            {TIMELINE_STEPS.map((step) => (
              <div key={step} className='flex items-start gap-3.5'>
                <Skeleton variant='circle' className='size-8 shrink-0' />
                <div className='pt-1'>
                  <SkeletonLine className='w-36' />
                  <SkeletonLine className='h-[18px] w-20' />
                </div>
              </div>
            ))}
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
