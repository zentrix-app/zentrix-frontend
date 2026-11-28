import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZCardHeader, ZGrid } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

// Shared by the route loading file and the home views while data loads
export function HomeSkeleton() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <ZGrid>
        {/* Top Row: Commission (8-col) + Wallet (4-col) -> min-h-[394px] */}
        <ZCard span={8} className='min-h-[394px]'>
          <ZCardBody className='flex h-full flex-col justify-between p-6'>
            <div className='flex items-start justify-between'>
              <div className='space-y-2'>
                <Skeleton className='h-3.5 w-32' />
                <div className='flex items-baseline gap-3'>
                  <Skeleton className='h-9 w-44' />
                  <Skeleton className='h-5 w-12' />
                  <Skeleton className='h-6 w-24 rounded-full' />
                </div>
                <Skeleton className='h-3.5 w-40' />
              </div>
            </div>
            <div className='mt-5'>
              <Skeleton className='h-[236px] w-full rounded-md' />
            </div>
          </ZCardBody>
        </ZCard>

        <ZCard span={4} className='min-h-[394px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-28' />}
            action={<Skeleton className='h-6 w-16 rounded-full' />}
          />
          <ZCardBody className='flex h-full flex-col justify-between gap-[18px]'>
            <div className='space-y-2'>
              <Skeleton className='h-3.5 w-28' />
              <Skeleton className='h-9 w-36' />
            </div>
            <div className='space-y-3 pt-2'>
              <div className='flex justify-between'>
                <Skeleton className='h-4 w-20' />
                <Skeleton className='h-4 w-24' />
              </div>
              <div className='flex justify-between'>
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-4 w-20' />
              </div>
              <Skeleton className='h-9 w-full rounded-xl' />
            </div>
          </ZCardBody>
        </ZCard>

        {/* 3 StatCards: 4-col each -> min-h-[148px] */}
        {Array.from({ length: 3 }).map((_, i) => (
          <ZCard key={i} span={4} className='min-h-[148px]'>
            <ZCardBody className='gap-3 px-6 py-5'>
              <div className='flex items-center justify-between'>
                <Skeleton className='h-3.5 w-24' />
                <Skeleton className='size-8 rounded-lg' />
              </div>
              <div className='flex items-end justify-between gap-3'>
                <div className='space-y-1.5'>
                  <div className='flex items-baseline gap-2'>
                    <Skeleton className='h-7 w-28' />
                    <Skeleton className='h-4 w-8' />
                  </div>
                  <div className='flex items-center gap-2'>
                    <Skeleton className='h-4 w-14' />
                    <Skeleton className='h-3 w-20' />
                  </div>
                </div>
                <Skeleton className='h-8 w-24 rounded-md' />
              </div>
            </ZCardBody>
          </ZCard>
        ))}

        {/* Mid Row: Split (8-col) + Action Items (4-col) -> min-h-[340px] */}
        <ZCard span={8} className='min-h-[340px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-40' />}
            action={<Skeleton className='h-5 w-24' />}
          />
          <ZCardBody className='space-y-4 p-5'>
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
          </ZCardBody>
        </ZCard>

        <ZCard span={4} className='min-h-[340px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-32' />}
            action={<Skeleton className='h-6 w-8 rounded-full' />}
          />
          <ZCardBody className='gap-2.5 p-5'>
            <Skeleton className='h-14 w-full rounded-[14px]' />
            <Skeleton className='h-14 w-full rounded-[14px]' />
            <Skeleton className='h-14 w-full rounded-[14px]' />
          </ZCardBody>
        </ZCard>

        {/* Bottom Row: Top Agents (8-col) + Activity Feed (4-col) -> min-h-[360px] */}
        <ZCard span={8} className='min-h-[360px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-44' />}
            action={<Skeleton className='h-5 w-24' />}
          />
          <ZCardBody className='space-y-3 p-5'>
            <Skeleton className='h-10 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
          </ZCardBody>
        </ZCard>

        <ZCard span={4} className='min-h-[360px]'>
          <ZCardHeader
            title={<Skeleton className='h-5 w-36' />}
            action={<Skeleton className='h-5 w-12' />}
          />
          <ZCardBody className='space-y-3 p-5'>
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
            <Skeleton className='h-12 w-full rounded-lg' />
          </ZCardBody>
        </ZCard>
      </ZGrid>
    </PageShellSkeleton>
  );
}
