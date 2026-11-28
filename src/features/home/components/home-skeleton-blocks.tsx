import { ZCard, ZCardBody, ZCardHeader } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';

const STAT_CARD_COUNT = 3;

export function CommissionSkeletonCard() {
  return (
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
  );
}

function SkeletonPairRow({ left, right }: { left: string; right: string }) {
  return (
    <div className='flex justify-between'>
      <Skeleton className={left} />
      <Skeleton className={right} />
    </div>
  );
}

export function WalletSkeletonCard() {
  return (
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
          <SkeletonPairRow left='h-4 w-20' right='h-4 w-24' />
          <SkeletonPairRow left='h-4 w-24' right='h-4 w-20' />
          <Skeleton className='h-9 w-full rounded-xl' />
        </div>
      </ZCardBody>
    </ZCard>
  );
}

export function StatSkeletonCard() {
  return (
    <ZCard span={4} className='min-h-[148px]'>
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
  );
}

export function StatSkeletonCards() {
  return Array.from({ length: STAT_CARD_COUNT }, (_, i) => <StatSkeletonCard key={i} />);
}

export interface ListSkeletonConfig {
  key: string;
  span: 4 | 8;
  minHeightClass: string;
  titleClass: string;
  actionClass: string;
  bodyClass: string;
  rowClasses: readonly string[];
}

export function ListSkeletonCard({
  span,
  minHeightClass,
  titleClass,
  actionClass,
  bodyClass,
  rowClasses
}: Omit<ListSkeletonConfig, 'key'>) {
  return (
    <ZCard span={span} className={minHeightClass}>
      <ZCardHeader
        title={<Skeleton className={titleClass} />}
        action={<Skeleton className={actionClass} />}
      />
      <ZCardBody className={bodyClass}>
        {rowClasses.map((rowClass, i) => (
          <Skeleton key={i} className={rowClass} />
        ))}
      </ZCardBody>
    </ZCard>
  );
}
