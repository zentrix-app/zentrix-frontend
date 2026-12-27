import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { SKELETON_SEGMENTED, SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { NotificationListSkeleton } from '@/features/notifications/components/notification-list';
import { cn } from '@/lib/utils';

const CHANNELS = [0, 1];

export default function NotificationsLoading() {
  return (
    <PageShellSkeleton actions={['w-[190px]']}>
      <ZGrid>
        <ZCard span={8}>
          <div className='px-6 pt-5 max-[700px]:px-4 max-[700px]:pt-4'>
            <Skeleton className={cn(SKELETON_SEGMENTED, 'w-full max-w-[420px]')} />
          </div>
          <ZCardBody>
            <NotificationListSkeleton />
          </ZCardBody>
        </ZCard>
        <div className='col-span-12 flex flex-col gap-5 max-[700px]:gap-3 min-[1181px]:col-span-4'>
          <ZCard>
            <ZCardHeader title={<SkeletonLine className='h-[22px] w-28' />} />
            <ZCardBody className='gap-1 pt-3'>
              {CHANNELS.map((channel) => (
                <div key={channel} className='flex items-center gap-3 py-3'>
                  <Skeleton className='size-8 shrink-0 rounded-[10px]' />
                  <div>
                    <SkeletonLine className='w-28' />
                    <SkeletonLine className='h-[17px] w-40' />
                  </div>
                </div>
              ))}
            </ZCardBody>
          </ZCard>
          <Skeleton variant='card' className='h-[62px]' />
        </div>
      </ZGrid>
    </PageShellSkeleton>
  );
}
