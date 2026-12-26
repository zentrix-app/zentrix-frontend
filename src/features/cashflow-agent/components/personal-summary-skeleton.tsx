import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { SkeletonLine } from '@/components/zentrix/skeleton-parts';

export function PersonalSummarySkeleton() {
  return (
    <>
      <ZCard tint span={12}>
        <ZCardBody className='gap-4 pt-5'>
          <div className='flex flex-col gap-1.5'>
            <SkeletonLine className='w-36' />
            <SkeletonLine className='h-[42px] w-56 max-[520px]:h-8 max-[520px]:w-48' />
            <SkeletonLine className='h-[19px] w-64' />
          </div>
          <div className='border-z-line-soft flex items-center justify-between gap-3 border-t pt-4'>
            <div className='flex flex-col gap-1'>
              <SkeletonLine className='w-28' />
              <SkeletonLine className='h-[27px] w-32' />
              <SkeletonLine className='h-[17px] w-24' />
            </div>
            <Skeleton className='h-10 w-20 rounded-xl max-[700px]:h-11' />
          </div>
        </ZCardBody>
      </ZCard>
      <Skeleton variant='card' className='col-span-12 h-[183px]' />
    </>
  );
}
